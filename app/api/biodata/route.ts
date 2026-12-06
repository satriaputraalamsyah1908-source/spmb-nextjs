import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { BIAYA_TES, METODE, cekBukti, cekNamaPengirim, cekNoPengirim, cekRef, cekTanggal } from "../../lib/pembayaran";
import {
  FORMULIR_KOSONG,
  cekFormulir,
  cekIjazah,
  cekJurusan,
  cekNama,
  cekNik,
  cekNisn,
  type Formulir,
} from "../../lib/validasi";
import { dbError, getPool } from "../../lib/server/db";
import { getSiswaId } from "../../lib/server/session";
import { ymd } from "../../lib/server/kepsek";

export const runtime = "nodejs";

// Berkas disimpan di luar folder public (tidak bisa dibuka lewat URL), dibuka lewat halaman admin yang dijaga login.
const DIR_IJAZAH = path.join(process.cwd(), "uploads", "ijazah");
const DIR_BUKTI = path.join(process.cwd(), "uploads", "bukti");
const KUNCI_FORMULIR = Object.keys(FORMULIR_KOSONG) as (keyof Formulir)[];

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
const noSession = () => NextResponse.json({ error: "Sesi habis. Silahkan masuk lagi." }, { status: 401 });

/* ---------- Ambil data (untuk mengisi formulir) ---------- */
export async function GET() {
  const akunId = await getSiswaId();
  if (!akunId) return noSession();

  try {
    const pool = await getPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.nama AS akun_nama, a.email,
              b.nama_lengkap, b.jurusan, b.nik, b.nisn, b.ijazah_nama_asli, b.status, b.hasil,
              b.jenis_kelamin, b.tempat_lahir, DATE_FORMAT(b.tanggal_lahir, '%Y-%m-%d') AS tanggal_lahir, b.agama, b.no_hp,
              b.alamat, b.kelurahan, b.kecamatan, b.kota, b.provinsi, b.kode_pos, b.asal_sekolah, b.tahun_lulus,
              b.nama_ayah, b.pekerjaan_ayah, b.nama_ibu, b.pekerjaan_ibu, b.no_hp_ortu
         FROM akun_siswa a
         LEFT JOIN biodata_siswa b ON b.akun_id = a.id
        WHERE a.id = ?`,
      [akunId]
    );
    const r = rows[0];
    if (!r) return noSession();

    const [tes] = await pool.execute<RowDataPacket[]>(
      `SELECT metode, tipe, nominal, nama_pengirim, status, DATE_FORMAT(tanggal_bayar, '%Y-%m-%d') AS tanggal_bayar
         FROM pembayaran WHERE akun_id = ? AND jenis = 'tes'`,
      [akunId]
    );

    const formulir = Object.fromEntries(KUNCI_FORMULIR.map((k) => [k, r[k] ?? ""])) as Formulir;
    return NextResponse.json({
      akun: { nama: r.akun_nama, email: r.email },
      biodata: r.nama_lengkap
        ? {
            nama: r.nama_lengkap,
            jurusan: r.jurusan,
            nik: r.nik,
            nisn: r.nisn,
            ijazah_nama_asli: r.ijazah_nama_asli,
            status: r.status,
            hasil: r.hasil,
            ...formulir,
          }
        : null,
      biayaTes: BIAYA_TES,
      pembayaranTes: tes[0] ?? null,
    });
  } catch (e) {
    return dbError(e);
  }
}

/* ---------- Simpan formulir (+ bukti biaya tes seleksi) ---------- */
export async function POST(req: Request) {
  const akunId = await getSiswaId();
  if (!akunId) return noSession();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Data tidak valid.");
  }
  const val = (k: string) => String(form.get(k) ?? "").trim();

  const nama = val("nama");
  const jurusan = String(form.get("jurusan") ?? "");
  const nik = val("nik");
  const nisn = val("nisn");
  const f = Object.fromEntries(KUNCI_FORMULIR.map((k) => [k, val(k)])) as Formulir;

  const err =
    cekNama(nama) || cekJurusan(jurusan) || cekNik(nik) || cekNisn(nisn) || Object.values(cekFormulir(f))[0] || null;
  if (err) return bad(err);

  const raw = form.get("ijazah");
  const file = raw instanceof File && raw.size > 0 ? raw : null;
  if (file) {
    const e = cekIjazah(file.name, file.size);
    if (e) return bad(e);
  }

  const baru: string[] = []; // file baru (dihapus kalau gagal)
  const conn = await (await getPool()).getConnection();
  try {
    const [rows] = await conn.execute<RowDataPacket[]>("SELECT * FROM biodata_siswa WHERE akun_id = ?", [akunId]);
    const old = rows[0];
    if (!file && !old) return bad("Ijazah/Surat Keterangan Lulus wajib diunggah.");

    const [tesRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, status, bukti_file FROM pembayaran WHERE akun_id = ? AND jenis = 'tes'",
      [akunId]
    );
    const tesLama = tesRows[0];
    // Bukti biaya tes wajib dikirim kalau belum pernah, atau kalau sebelumnya ditolak admin
    const perluBayar = !tesLama || tesLama.status === "ditolak";

    let metodeId = "";
    let namaPengirim = "";
    let noPengirim = "";
    let ref = "";
    let tanggal = "";
    let bukti: File | null = null;
    if (perluBayar) {
      metodeId = val("metode");
      const m = METODE.find((x) => x.id === metodeId);
      if (!m) return bad("Pilih metode pembayaran biaya tes seleksi.");
      namaPengirim = val("nama_pengirim");
      noPengirim = val("no_pengirim");
      ref = val("no_referensi");
      tanggal = val("tanggal");
      const e = cekNamaPengirim(namaPengirim) || cekNoPengirim(m.tipe, noPengirim) || cekRef(ref) || cekTanggal(tanggal);
      if (e) return bad(e);
      const rb = form.get("bukti");
      bukti = rb instanceof File && rb.size > 0 ? rb : null;
      if (!bukti) return bad("Bukti pembayaran biaya tes wajib diunggah.");
      const eb = cekBukti(bukti.name, bukti.size);
      if (eb) return bad(eb);
    }

    // Periode pendaftaran & kuota (hanya untuk pendaftar baru)
    if (!old) {
      const [sis] = await conn.query<RowDataPacket[]>(
        `SELECT DATE_FORMAT(periode_mulai, '%Y-%m-%d') AS mulai, DATE_FORMAT(periode_selesai, '%Y-%m-%d') AS selesai,
                maks_peserta AS maks FROM pengaturan_sistem WHERE id = 1`
      );
      const st = sis[0];
      if (st?.mulai && st?.selesai) {
        const hariIni = ymd(new Date());
        const tgl = (v: string) => v.split("-").reverse().join("/");
        if (hariIni < st.mulai) return bad(`Pendaftaran belum dibuka. Periode pendaftaran: ${tgl(st.mulai)} - ${tgl(st.selesai)}.`);
        if (hariIni > st.selesai) return bad(`Pendaftaran sudah ditutup. Periode pendaftaran: ${tgl(st.mulai)} - ${tgl(st.selesai)}.`);
      }
      if (st?.maks) {
        const [jml] = await conn.query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM biodata_siswa");
        if (Number(jml[0].n) >= Number(st.maks)) return bad(`Kuota pendaftaran sudah penuh (maksimal ${st.maks} peserta).`);
      }
    }

    // ---- tulis file ----
    let ijazahFile: string = old?.ijazah_file ?? "";
    let ijazahAsli: string = old?.ijazah_nama_asli ?? "";
    if (file) {
      await mkdir(DIR_IJAZAH, { recursive: true });
      ijazahFile = `${akunId}-${Date.now()}.${file.name.split(".").pop()!.toLowerCase()}`;
      const p = path.join(DIR_IJAZAH, ijazahFile);
      await writeFile(p, Buffer.from(await file.arrayBuffer()));
      baru.push(p);
      ijazahAsli = file.name.slice(-200);
    }
    let buktiFile = "";
    if (bukti) {
      await mkdir(DIR_BUKTI, { recursive: true });
      buktiFile = `${akunId}-${Date.now()}.${bukti.name.split(".").pop()!.toLowerCase()}`;
      const p = path.join(DIR_BUKTI, buktiFile);
      await writeFile(p, Buffer.from(await bukti.arrayBuffer()));
      baru.push(p);
    }

    // ---- tulis database (satu transaksi) ----
    await conn.beginTransaction();
    const nilaiForm = KUNCI_FORMULIR.map((k) => (f[k] === "" ? null : f[k]));

    if (old) {
      const berubah =
        !!file ||
        old.nama_lengkap !== nama ||
        old.jurusan !== jurusan ||
        old.nik !== nik ||
        old.nisn !== nisn ||
        KUNCI_FORMULIR.some((k) => (old[k] instanceof Date ? ymd(old[k] as Date) : String(old[k] ?? "")) !== f[k]);
      const statusBaru = berubah ? "terdaftar" : (old.status as string);
      await conn.execute(
        `UPDATE biodata_siswa
            SET nama_lengkap = ?, jurusan = ?, nik = ?, nisn = ?, ijazah_file = ?, ijazah_nama_asli = ?, status = ?,
                ${KUNCI_FORMULIR.map((k) => `${k} = ?`).join(", ")}
          WHERE akun_id = ?`,
        [nama, jurusan, nik, nisn, ijazahFile, ijazahAsli, statusBaru, ...nilaiForm, akunId]
      );
    } else {
      await conn.execute(
        `INSERT INTO biodata_siswa
           (akun_id, nama_lengkap, jurusan, nik, nisn, ijazah_file, ijazah_nama_asli, ${KUNCI_FORMULIR.join(", ")})
         VALUES (?, ?, ?, ?, ?, ?, ?, ${KUNCI_FORMULIR.map(() => "?").join(", ")})`,
        [akunId, nama, jurusan, nik, nisn, ijazahFile, ijazahAsli, ...nilaiForm]
      );
    }

    if (bukti) {
      const m = METODE.find((x) => x.id === metodeId)!;
      const bawaan = [m.id, m.tipe, BIAYA_TES, namaPengirim, noPengirim, ref || null, tanggal, buktiFile, bukti.name.slice(-200)];
      if (tesLama) {
        await conn.execute(
          `UPDATE pembayaran
              SET metode = ?, tipe = ?, nominal = ?, nama_pengirim = ?, no_pengirim = ?, no_referensi = ?,
                  tanggal_bayar = ?, bukti_file = ?, bukti_nama_asli = ?, status = 'menunggu', dibuat_pada = CURRENT_TIMESTAMP
            WHERE id = ?`,
          [...bawaan, tesLama.id]
        );
      } else {
        await conn.execute(
          `INSERT INTO pembayaran
             (akun_id, jenis, metode, tipe, nominal, nama_pengirim, no_pengirim, no_referensi, tanggal_bayar, bukti_file, bukti_nama_asli, status)
           VALUES (?, 'tes', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'menunggu')`,
          [akunId, ...bawaan]
        );
      }
    }
    await conn.commit();

    // File lama dihapus setelah semuanya tersimpan
    if (file && old?.ijazah_file) await unlink(path.join(DIR_IJAZAH, path.basename(String(old.ijazah_file)))).catch(() => {});
    if (bukti && tesLama?.bukti_file) await unlink(path.join(DIR_BUKTI, path.basename(String(tesLama.bukti_file)))).catch(() => {});

    return NextResponse.json({ ok: true, ijazah_nama_asli: ijazahAsli, pembayaran_tes: bukti ? "menunggu" : (tesLama?.status ?? null) });
  } catch (e) {
    await conn.rollback().catch(() => {});
    for (const p of baru) await unlink(p).catch(() => {});
    return dbError(e);
  } finally {
    conn.release();
  }
}
