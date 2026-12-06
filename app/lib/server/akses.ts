import type { RowDataPacket } from "mysql2";
import type { Pool } from "mysql2/promise";

export type StatusBayar = "belum" | "menunggu" | "terverifikasi" | "ditolak";

export type Akses = {
  biodata: boolean; // formulir sudah pernah disimpan
  tes: StatusBayar; // status pembayaran biaya tes seleksi (dikirim di formulir)
  jurusan: StatusBayar; // status pembayaran biaya jurusan (setelah lulus)
  ujianMulai: boolean;
  seleksiTerbuka: boolean; // boleh mengerjakan tes seleksi
  lulus: boolean; // sudah dinyatakan lulus -> boleh membayar biaya jurusan
  hasil: "lulus" | "tidak_lulus" | null;
  status: "terdaftar" | "terverifikasi" | "lolos" | null;
  jurusanPilihan: string | null;
};

/** Satu pintu untuk menentukan menu apa yang terbuka untuk siswa. */
export async function aksesSiswa(pool: Pool, akunId: number): Promise<Akses> {
  const [bio] = await pool.execute<RowDataPacket[]>(
    "SELECT status, hasil, jurusan FROM biodata_siswa WHERE akun_id = ?",
    [akunId]
  );
  const [bayar] = await pool.execute<RowDataPacket[]>("SELECT jenis, status FROM pembayaran WHERE akun_id = ?", [akunId]);
  const [uj] = await pool.execute<RowDataPacket[]>("SELECT id FROM ujian_siswa WHERE akun_id = ?", [akunId]);

  const st = (jenis: string): StatusBayar => (bayar.find((p) => p.jenis === jenis)?.status as StatusBayar | undefined) ?? "belum";
  const b = bio[0];
  const tes = st("tes");
  const ujianMulai = uj.length > 0;
  // Seleksi baru terbuka setelah admin memverifikasi bukti biaya tes (atau ujian memang sudah berjalan).
  const seleksiTerbuka = !!b && (tes === "terverifikasi" || ujianMulai);
  const lulus = !!b && (b.hasil === "lulus" || b.status === "lolos");

  return {
    biodata: !!b,
    tes,
    jurusan: st("jurusan"),
    ujianMulai,
    seleksiTerbuka,
    lulus,
    hasil: (b?.hasil as Akses["hasil"]) ?? null,
    status: (b?.status as Akses["status"]) ?? null,
    jurusanPilihan: (b?.jurusan as string | undefined) ?? null,
  };
}
