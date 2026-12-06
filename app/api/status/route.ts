import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { dbError, getPool } from "../../lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Halaman publik "Status Pendaftaran" (tanpa login).
// Hanya data yang aman ditampilkan: NIK, NISN, email, dan berkas TIDAK disertakan.
export async function GET() {
  try {
    const pool = await getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, nama_lengkap AS nama, jurusan, status, hasil, nilai,
              DATE_FORMAT(dibuat_pada, '%Y-%m-%d') AS tanggal, YEAR(dibuat_pada) AS tahun
         FROM biodata_siswa`
    );

    // Peringkat: nilai tertinggi = 1 (nilai sama -> peringkat sama)
    const bernilai = rows
      .filter((r) => r.nilai !== null)
      .map((r) => ({ id: r.id as number, n: Number(r.nilai) }))
      .sort((a, b) => b.n - a.n);
    const peringkat = new Map<number, number>();
    bernilai.forEach((x, i) => {
      peringkat.set(x.id, i > 0 && bernilai[i - 1].n === x.n ? peringkat.get(bernilai[i - 1].id)! : i + 1);
    });

    const daftar = rows
      .map((r) => ({
        id: r.id as number,
        nomor: `SPMB${(Number(r.tahun) % 100) || 26}${String(r.id).padStart(6, "0")}`,
        nama: r.nama as string,
        jurusan: r.jurusan as string,
        status: r.status as string,
        hasil: (r.hasil as string | null) ?? null,
        nilai: r.nilai === null ? null : Number(r.nilai),
        peringkat: peringkat.get(r.id as number) ?? null,
        tanggal: r.tanggal as string,
      }))
      .sort((a, b) => (a.peringkat ?? Infinity) - (b.peringkat ?? Infinity) || a.id - b.id);

    const n = (s: string) => rows.filter((r) => r.status === s).length;
    return NextResponse.json({
      ringkasan: { total: rows.length, terdaftar: n("terdaftar"), terverifikasi: n("terverifikasi"), lolos: n("lolos") },
      daftar,
    });
  } catch (e) {
    return dbError(e);
  }
}
