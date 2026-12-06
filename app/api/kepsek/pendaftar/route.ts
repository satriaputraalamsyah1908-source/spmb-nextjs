import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { dbError, getPool } from "../../../lib/server/db";
import { getStaffRole } from "../../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Kepala sekolah HANYA BISA MELIHAT data pendaftar (tidak ada ubah / hapus di sini).
// Berkas ijazah sengaja tidak disertakan: yang tampil hanya data diri.
export async function GET() {
  const role = await getStaffRole();
  if (role !== "kepsek" && role !== "admin") {
    return NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });
  }
  try {
    const pool = await getPool();
    const [daftar] = await pool.query<RowDataPacket[]>(
      `SELECT b.id, b.nama_lengkap AS nama, a.email, b.nik, b.nisn, b.jurusan,
              b.status, b.nilai, b.dibuat_pada
         FROM biodata_siswa b
         JOIN akun_siswa a ON a.id = b.akun_id
        ORDER BY b.dibuat_pada DESC, b.id DESC`
    );
    return NextResponse.json({ daftar });
  } catch (e) {
    return dbError(e);
  }
}
