import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { dbError, getPool } from "../../../lib/server/db";
import { getStaffRole } from "../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Kepala sekolah HANYA BISA MELIHAT laporan pembayaran (tidak ada verifikasi / ubah / hapus).
// File bukti pembayaran sengaja tidak disertakan.
export async function GET() {
  const role = await getStaffRole();
  if (role !== "kepsek" && role !== "admin") {
    return NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });
  }
  try {
    const pool = await getPool();
    const [daftar] = await pool.query<RowDataPacket[]>(
      `SELECT p.id, b.id AS biodata_id, b.dibuat_pada AS daftar_pada,
              COALESCE(b.nama_lengkap, a.nama) AS nama, b.nisn, b.jurusan, a.email,
              p.jenis, p.metode, p.tipe, p.nominal, p.nama_pengirim, p.no_pengirim, p.no_referensi,
              DATE_FORMAT(p.tanggal_bayar, '%Y-%m-%d') AS tanggal_bayar,
              p.dibuat_pada, p.status
         FROM pembayaran p
         JOIN akun_siswa a ON a.id = p.akun_id
         LEFT JOIN biodata_siswa b ON b.akun_id = p.akun_id
        ORDER BY p.dibuat_pada DESC, p.id DESC`
    );
    return NextResponse.json({ daftar });
  } catch (e) {
    return dbError(e);
  }
}
