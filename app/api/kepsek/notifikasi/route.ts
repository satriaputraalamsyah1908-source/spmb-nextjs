import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { dbError, getPool } from "../../../lib/server/db";
import { bacaKepsek, wajibKepsek } from "../../../lib/server/kepsek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Item = { jenis: "pendaftar" | "bayar"; teks: string; waktu: string };

// Aktivitas terbaru (pendaftar baru & pembayaran masuk), sesuai pilihan notifikasi Kepala Sekolah.
export async function GET() {
  const no = await wajibKepsek();
  if (no) return no;
  try {
    const pool = await getPool();
    const k = await bacaKepsek();
    const hasil: Item[] = [];

    if (k.notif_pendaftar) {
      const [r] = await pool.query<RowDataPacket[]>(
        "SELECT nama_lengkap, jurusan, dibuat_pada FROM biodata_siswa ORDER BY dibuat_pada DESC, id DESC LIMIT 10"
      );
      for (const x of r)
        hasil.push({ jenis: "pendaftar", teks: `Pendaftar baru: ${x.nama_lengkap} (${x.jurusan})`, waktu: new Date(x.dibuat_pada).toISOString() });
    }
    if (k.notif_bayar) {
      const [r] = await pool.query<RowDataPacket[]>(
        `SELECT COALESCE(b.nama_lengkap, a.nama) AS nama, p.metode, p.nominal, p.status, p.dibuat_pada
           FROM pembayaran p JOIN akun_siswa a ON a.id = p.akun_id
           LEFT JOIN biodata_siswa b ON b.akun_id = p.akun_id
          ORDER BY p.dibuat_pada DESC, p.id DESC LIMIT 10`
      );
      for (const x of r)
        hasil.push({
          jenis: "bayar",
          teks: `Pembayaran masuk dari ${x.nama} via ${String(x.metode).toUpperCase()} (Rp ${String(x.nominal).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}) - ${
            x.status === "terverifikasi" ? "berhasil" : x.status === "ditolak" ? "ditolak" : "menunggu verifikasi"
          }`,
          waktu: new Date(x.dibuat_pada).toISOString(),
        });
    }
    hasil.sort((a, b) => (a.waktu < b.waktu ? 1 : -1));
    return NextResponse.json({ daftar: hasil.slice(0, 15) });
  } catch (e) {
    return dbError(e);
  }
}
