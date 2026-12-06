import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { dbError, getPool } from "../../../../lib/server/db";
import { getStaffRole } from "../../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Data untuk "Export Data" di Hasil Seleksi admin (surat pernyataan hasil seleksi).
// Hanya pendaftar yang SUDAH diputuskan (lulus / tidak lulus) yang disertakan.
export async function GET() {
  if ((await getStaffRole()) !== "admin") {
    return NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });
  }
  try {
    const pool = await getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, nama_lengkap, nisn, jurusan, nilai, hasil, keterangan,
              DATE_FORMAT(tanggal_seleksi, '%Y-%m-%d') AS tanggal_seleksi,
              YEAR(dibuat_pada) AS tahun
         FROM biodata_siswa
        ORDER BY id`
    );

    const sudah = rows.filter((r) => r.hasil === "lulus" || r.hasil === "tidak_lulus");
    const daftar = sudah.map((r) => ({
      id: r.id as number,
      nomor: `SPMB${(Number(r.tahun) % 100) || 26}${String(r.id).padStart(6, "0")}`,
      nama: r.nama_lengkap as string,
      nisn: r.nisn as string,
      jurusan: r.jurusan as string,
      nilai: r.nilai === null ? null : Number(r.nilai),
      hasil: r.hasil as "lulus" | "tidak_lulus",
      keterangan: (r.keterangan as string | null) ?? null,
      tanggal_seleksi: (r.tanggal_seleksi as string | null) ?? null,
    }));

    // Penandatangan: data Kepala Sekolah dari menu Pengaturan (kalau ada)
    let penandatangan = { nama: "Kepala Sekolah", nip: "", jabatan: "Kepala Sekolah" };
    try {
      const [k] = await pool.query<RowDataPacket[]>("SELECT nama, nip, jabatan FROM pengaturan_kepsek WHERE id = 1");
      if (k[0]) {
        penandatangan = {
          nama: String(k[0].nama || penandatangan.nama),
          nip: String(k[0].nip || ""),
          jabatan: String(k[0].jabatan || penandatangan.jabatan),
        };
      }
    } catch {
      /* pakai nilai bawaan */
    }

    return NextResponse.json({ daftar, belumDiputuskan: rows.length - sudah.length, penandatangan });
  } catch (e) {
    return dbError(e);
  }
}
