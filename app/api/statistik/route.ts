import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { JURUSAN } from "../../lib/validasi";
import { dbError, getPool } from "../../lib/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN = 7; // 7 bulan terakhir (termasuk bulan ini)

// Statistik publik (hanya angka ringkasan, tanpa data pribadi).
export async function GET() {
  try {
    const pool = await getPool();

    // Daftar 7 bulan terakhir
    const sekarang = new Date();
    const bulan: { ym: string; label: string; tahun: number }[] = [];
    for (let i = BULAN - 1; i >= 0; i--) {
      const d = new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1);
      bulan.push({
        ym: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: NAMA_BULAN[d.getMonth()],
        tahun: d.getFullYear(),
      });
    }
    const awal = `${bulan[0].ym}-01`;

    const [pd] = await pool.query<RowDataPacket[]>(
      `SELECT DATE_FORMAT(dibuat_pada, '%Y-%m') AS ym, COUNT(*) AS n
         FROM biodata_siswa WHERE dibuat_pada >= ? GROUP BY ym`,
      [awal]
    );
    const [by] = await pool.query<RowDataPacket[]>(
      `SELECT DATE_FORMAT(dibuat_pada, '%Y-%m') AS ym, COUNT(*) AS n
         FROM pembayaran WHERE status = 'terverifikasi' AND dibuat_pada >= ? GROUP BY ym`,
      [awal]
    );
    const [st] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total, SUM(status = 'terdaftar') AS terdaftar,
              SUM(status = 'terverifikasi') AS terverifikasi, SUM(status = 'lolos') AS lolos
         FROM biodata_siswa`
    );
    const [jr] = await pool.query<RowDataPacket[]>("SELECT jurusan, COUNT(*) AS n FROM biodata_siswa GROUP BY jurusan");

    const ambil = (rows: RowDataPacket[]) => {
      const m = new Map(rows.map((r) => [String(r.ym), Number(r.n)]));
      return bulan.map((b) => m.get(b.ym) ?? 0);
    };
    const j = new Map(jr.map((r) => [String(r.jurusan), Number(r.n)]));
    const s = st[0];

    return NextResponse.json({
      bulan: bulan.map((b) => ({ label: b.label, tahun: b.tahun })),
      pendaftar: ambil(pd),
      bayar: ambil(by),
      ringkasan: {
        total: Number(s.total),
        terdaftar: Number(s.terdaftar ?? 0),
        terverifikasi: Number(s.terverifikasi ?? 0),
        lolos: Number(s.lolos ?? 0),
      },
      jurusan: (JURUSAN as readonly string[]).map((nama) => ({ nama, jumlah: j.get(nama) ?? 0 })),
    });
  } catch (e) {
    return dbError(e);
  }
}
