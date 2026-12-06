import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import {
  JENIS_PENDAFTARAN,
  METODE,
  biayaJurusan,
  cekBukti,
  cekNamaPengirim,
  cekNoPengirim,
  cekRef,
  cekTanggal,
} from "../../lib/pembayaran";
import { aksesSiswa } from "../../lib/server/akses";
import { dbError, getPool } from "../../lib/server/db";
import { getSiswaId } from "../../lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Pembayaran BIAYA JURUSAN: hanya untuk siswa yang sudah dinyatakan lulus seleksi.
// (Biaya tes seleksi Rp 200.000 dibayar di formulir pendaftaran: lihat api/biodata.)
const DIR = path.join(process.cwd(), "uploads", "bukti");

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const noSession = () => NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });

/* ---------- Info pembayaran biaya jurusan ---------- */
export async function GET() {
  const akunId = await getSiswaId();
  if (!akunId) return noSession();

  try {
    const pool = await getPool();
    const akses = await aksesSiswa(pool, akunId);
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT b.id AS biodata_id, b.nama_lengkap, b.nisn, b.jurusan,
              p.metode, p.tipe, p.nominal, p.status AS bayar_status,
              DATE_FORMAT(p.tanggal_bayar, '%Y-%m-%d') AS tanggal_bayar, p.dibuat_pada
         FROM akun_siswa a
         LEFT JOIN biodata_siswa b ON b.akun_id = a.id
         LEFT JOIN pembayaran p ON p.akun_id = a.id AND p.jenis = 'jurusan'
        WHERE a.id = ?`,
      [akunId]
    );
    const r = rows[0];
    if (!r) return noSession();

    const ada = !!r.metode;
    const status = ada ? (r.bayar_status as string) : "belum";
    // Pembayaran yang sudah dikirim / terverifikasi memakai nominal yang tercatat.
    // Selain itu (belum bayar / ditolak) memakai biaya sesuai jurusan pilihan saat ini.
    const biaya = ada && status !== "ditolak" ? Number(r.nominal) : biayaJurusan(r.jurusan);

    return NextResponse.json({
      biaya, // = biaya jurusan saja
      jenis: JENIS_PENDAFTARAN,
      biodata: r.biodata_id ? { nama: r.nama_lengkap, nisn: r.nisn, jurusan: r.jurusan } : null,
      boleh_bayar: akses.lulus, // ditagih setelah dinyatakan lulus
      hasil: akses.hasil,
      lunas: status === "terverifikasi",
      status,
      pembayaran: ada
        ? {
            metode: r.metode,
            tipe: r.tipe,
            nominal: r.nominal,
            status: r.bayar_status,
            tanggal_bayar: r.tanggal_bayar,
            dibuat_pada: r.dibuat_pada,
          }
        : null,
    });
  } catch (e) {
    return dbError(e);
  }
}

/* ---------- Konfirmasi pembayaran biaya jurusan ---------- */
export async function POST(req: Request) {
  const akunId = await getSiswaId();
  if (!akunId) return noSession();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Data tidak valid.");
  }

  const m = METODE.find((x) => x.id === String(form.get("metode") ?? ""));
  if (!m) return bad("Metode pembayaran tidak valid.");

  const nama = String(form.get("nama_pengirim") ?? "").trim();
  const noPengirim = String(form.get("no_pengirim") ?? "").trim();
  const ref = String(form.get("no_referensi") ?? "").trim();
  const tanggal = String(form.get("tanggal") ?? "");

  const err = cekNamaPengirim(nama) || cekNoPengirim(m.tipe, noPengirim) || cekRef(ref) || cekTanggal(tanggal);
  if (err) return bad(err);

  const raw = form.get("bukti");
  const file = raw instanceof File && raw.size > 0 ? raw : null;
  if (!file) return bad("Bukti pembayaran wajib diunggah.");
  const eb = cekBukti(file.name, file.size);
  if (eb) return bad(eb);

  let newPath: string | null = null;
  try {
    const pool = await getPool();

    const akses = await aksesSiswa(pool, akunId);
    if (!akses.biodata) return bad("Lengkapi formulir pendaftaran terlebih dahulu.");
    if (!akses.lulus) return bad("Biaya jurusan hanya ditagih setelah kamu dinyatakan lulus seleksi.", 403);

    const [bio] = await pool.execute<RowDataPacket[]>("SELECT jurusan FROM biodata_siswa WHERE akun_id = ?", [akunId]);
    // Nominal dihitung di server dari jurusan yang dipilih siswa (tidak bisa diubah dari browser)
    const biaya = biayaJurusan(bio[0]?.jurusan);

    const [sudah] = await pool.execute<RowDataPacket[]>(
      "SELECT id, status, bukti_file FROM pembayaran WHERE akun_id = ? AND jenis = 'jurusan'",
      [akunId]
    );
    const lama = sudah[0];
    if (lama && lama.status !== "ditolak") {
      return bad(
        lama.status === "terverifikasi"
          ? "Pembayaran kamu sudah terverifikasi."
          : "Pembayaran kamu sedang menunggu verifikasi admin.",
        409
      );
    }

    const ext = file.name.split(".").pop()!.toLowerCase();
    await mkdir(DIR, { recursive: true });
    const fileName = `${akunId}-${Date.now()}.${ext}`;
    newPath = path.join(DIR, fileName);
    await writeFile(newPath, Buffer.from(await file.arrayBuffer()));

    if (lama) {
      await pool.execute(
        `UPDATE pembayaran
            SET metode = ?, tipe = ?, nominal = ?, nama_pengirim = ?, no_pengirim = ?, no_referensi = ?,
                tanggal_bayar = ?, bukti_file = ?, bukti_nama_asli = ?, status = 'menunggu',
                dibuat_pada = CURRENT_TIMESTAMP
          WHERE id = ?`,
        [m.id, m.tipe, biaya, nama, noPengirim, ref || null, tanggal, fileName, file.name.slice(-200), lama.id]
      );
      await unlink(path.join(DIR, path.basename(String(lama.bukti_file)))).catch(() => {});
    } else {
      await pool.execute(
        `INSERT INTO pembayaran
           (akun_id, jenis, metode, tipe, nominal, nama_pengirim, no_pengirim, no_referensi,
            tanggal_bayar, bukti_file, bukti_nama_asli, status)
         VALUES (?, 'jurusan', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu')`,
        [akunId, m.id, m.tipe, biaya, nama, noPengirim, ref || null, tanggal, fileName, file.name.slice(-200)]
      );
    }

    return NextResponse.json({ ok: true, status: "menunggu", biaya });
  } catch (e) {
    if (newPath) await unlink(newPath).catch(() => {});
    if ((e as { code?: string })?.code === "ER_DUP_ENTRY") return bad("Pembayaran kamu sudah tercatat.", 409);
    return dbError(e);
  }
}
