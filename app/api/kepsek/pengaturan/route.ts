import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { cekSistem, LOGOUT_PILIHAN, VERSI_APP } from "../../../lib/kepsek";
import { dbError, getPool } from "../../../lib/server/db";
import { bacaKepsek, wajibKepsek } from "../../../lib/server/kepsek";
import { clearStaffCookie } from "../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Semua pengaturan untuk halaman Pengaturan Kepala Sekolah.
export async function GET() {
  const no = await wajibKepsek();
  if (no) return no;
  try {
    const pool = await getPool();
    const k = await bacaKepsek();
    const [sis] = await pool.query<RowDataPacket[]>(
      `SELECT DATE_FORMAT(periode_mulai, '%Y-%m-%d') AS mulai, DATE_FORMAT(periode_selesai, '%Y-%m-%d') AS selesai,
              maks_peserta AS maks, diubah_pada FROM pengaturan_sistem WHERE id = 1`
    );
    const s = sis[0];
    const terakhir = [k.diubah_pada, s.diubah_pada].map((d) => new Date(d).getTime()).sort((a, b) => b - a)[0];
    return NextResponse.json({
      profil: { nama: k.nama, nip: k.nip, jabatan: k.jabatan, email: k.email, foto: !!k.foto_file },
      akun: { logout_menit: k.logout_menit, aktif: !!k.aktif },
      notif: { pendaftar: !!k.notif_pendaftar, bayar: !!k.notif_bayar },
      sistem: { mulai: s.mulai ?? "", selesai: s.selesai ?? "", maks: s.maks === null ? "" : String(s.maks) },
      info: {
        versi: VERSI_APP,
        diperbarui: new Date(terakhir).toISOString(),
        login_terakhir: k.login_terakhir ? new Date(k.login_terakhir).toISOString() : null,
      },
    });
  } catch (e) {
    return dbError(e);
  }
}

// Simpan satu bagian: { bagian: "akun" | "notif" | "sistem", ... }
export async function PUT(req: Request) {
  const no = await wajibKepsek();
  if (no) return no;

  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });
  }
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

  try {
    const pool = await getPool();

    if (b.bagian === "akun") {
      const sets: string[] = [];
      const vals: number[] = [];
      if (b.logout_menit !== undefined) {
        const m = Number(b.logout_menit);
        if (!LOGOUT_PILIHAN.includes(m)) return bad("Pilihan logout otomatis tidak valid.");
        sets.push("logout_menit = ?");
        vals.push(m);
      }
      if (b.aktif !== undefined) {
        sets.push("aktif = ?");
        vals.push(b.aktif ? 1 : 0);
      }
      if (!sets.length) return bad("Tidak ada data yang diubah.");
      await pool.execute(`UPDATE pengaturan_kepsek SET ${sets.join(", ")} WHERE id = 1`, vals);
      // Akun dinonaktifkan -> langsung keluar
      if (b.aktif === false) await clearStaffCookie();
      return NextResponse.json({ ok: true });
    }

    if (b.bagian === "notif") {
      await pool.execute("UPDATE pengaturan_kepsek SET notif_pendaftar = ?, notif_bayar = ? WHERE id = 1", [
        b.pendaftar ? 1 : 0,
        b.bayar ? 1 : 0,
      ]);
      return NextResponse.json({ ok: true });
    }

    if (b.bagian === "sistem") {
      const v = { mulai: String(b.mulai ?? ""), selesai: String(b.selesai ?? ""), maks: String(b.maks ?? "") };
      const err = cekSistem(v);
      if (err) return bad(err);
      await pool.execute(
        "UPDATE pengaturan_sistem SET periode_mulai = ?, periode_selesai = ?, maks_peserta = ? WHERE id = 1",
        [v.mulai || null, v.selesai || null, v.maks.trim() === "" ? null : Number(v.maks)]
      );
      return NextResponse.json({ ok: true });
    }

    return bad("Bagian pengaturan tidak dikenal.");
  } catch (e) {
    return dbError(e);
  }
}
