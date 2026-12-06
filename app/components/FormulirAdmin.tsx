"use client";

// Admin: lihat & edit isi formulir pendaftaran lengkap (dipakai di modal Detail Pendaftar).
import { useState } from "react";
import { rupiah } from "../lib/pembayaran";
import { AGAMA, FORMULIR_KOSONG, JENIS_KELAMIN, JURUSAN, cekFormulir, cekJurusan, cekNama, cekNik, cekNisn, type Formulir } from "../lib/validasi";
import "../styles/formulirAdmin.css";

type Core = { nama: string; jurusan: string; nik: string; nisn: string };
type Form = Core & Formulir;
type Bayar = { metode: string; tipe: string; nominal: number; nama_pengirim: string; no_pengirim: string; no_referensi: string; tanggal_bayar: string; status: string } | null;

const LABEL: Record<keyof Form, string> = {
  nama: "Nama Lengkap",
  jurusan: "Jurusan",
  nik: "NIK",
  nisn: "NISN",
  jenis_kelamin: "Jenis Kelamin",
  tempat_lahir: "Tempat Lahir",
  tanggal_lahir: "Tanggal Lahir",
  agama: "Agama",
  no_hp: "No. HP",
  alamat: "Alamat",
  kelurahan: "Kelurahan/Desa",
  kecamatan: "Kecamatan",
  kota: "Kota/Kabupaten",
  provinsi: "Provinsi",
  kode_pos: "Kode Pos",
  asal_sekolah: "Asal Sekolah",
  tahun_lulus: "Tahun Lulus",
  nama_ayah: "Nama Ayah",
  pekerjaan_ayah: "Pekerjaan Ayah",
  nama_ibu: "Nama Ibu",
  pekerjaan_ibu: "Pekerjaan Ibu",
  no_hp_ortu: "No. HP Orang Tua",
};
const GRUP: { judul: string; keys: (keyof Form)[] }[] = [
  { judul: "Data Pribadi", keys: ["nama", "jurusan", "nik", "nisn", "jenis_kelamin", "tempat_lahir", "tanggal_lahir", "agama", "no_hp"] },
  { judul: "Alamat", keys: ["alamat", "kelurahan", "kecamatan", "kota", "provinsi", "kode_pos"] },
  { judul: "Asal Sekolah", keys: ["asal_sekolah", "tahun_lulus"] },
  { judul: "Orang Tua / Wali", keys: ["nama_ayah", "pekerjaan_ayah", "nama_ibu", "pekerjaan_ibu", "no_hp_ortu"] },
];

export default function FormulirAdmin({ id, onSaved }: { id: number; onSaved: () => void }) {
  const [buka, setBuka] = useState(false);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [bayar, setBayar] = useState<Bayar>(null);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function muat() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/pendaftar/${id}`, { cache: "no-store" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Gagal memuat formulir.");
      const f = { ...FORMULIR_KOSONG, nama: j.formulir.nama, jurusan: j.formulir.jurusan, nik: j.formulir.nik, nisn: j.formulir.nisn } as Form;
      for (const k of Object.keys(FORMULIR_KOSONG) as (keyof Formulir)[]) f[k] = j.formulir[k] ?? "";
      setForm(f);
      setBayar(j.pembayaranTes);
    } catch (e) {
      setMsg({ t: "err", s: e instanceof Error ? e.message : "Gagal memuat formulir." });
    } finally {
      setBusy(false);
    }
  }

  async function simpan() {
    if (!form) return;
    const err = cekNama(form.nama) || cekJurusan(form.jurusan) || cekNik(form.nik) || cekNisn(form.nisn) || Object.values(cekFormulir(form))[0];
    if (err) return setMsg({ t: "err", s: err });
    setBusy(true);
    setMsg(null);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(form)) fd.set(k, String(v).trim());
      const res = await fetch(`/api/admin/pendaftar/${id}`, { method: "PUT", body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error ?? "Gagal menyimpan.");
      setEdit(false);
      setMsg({ t: "ok", s: "Formulir tersimpan." });
      onSaved();
    } catch (e) {
      setMsg({ t: "err", s: e instanceof Error ? e.message : "Gagal menyimpan." });
    } finally {
      setBusy(false);
    }
  }

  const tampil = (k: keyof Form) => {
    if (!form) return "";
    const v = form[k];
    if (k === "jenis_kelamin") return JENIS_KELAMIN.find((j) => j.v === v)?.t ?? (v || "-");
    if (k === "tanggal_lahir" && v) return v.split("-").reverse().join("/");
    return v || "-";
  };

  const input = (k: keyof Form) => {
    if (!form) return null;
    const set = (v: string) => setForm({ ...form, [k]: v });
    if (k === "jurusan")
      return (
        <select value={form.jurusan} onChange={(e) => set(e.target.value)}>
          <option value="">Pilih</option>
          {JURUSAN.map((j) => (
            <option key={j} value={j}>{j}</option>
          ))}
        </select>
      );
    if (k === "jenis_kelamin")
      return (
        <select value={form.jenis_kelamin} onChange={(e) => set(e.target.value)}>
          <option value="">Pilih</option>
          {JENIS_KELAMIN.map((j) => (
            <option key={j.v} value={j.v}>{j.t}</option>
          ))}
        </select>
      );
    if (k === "agama")
      return (
        <select value={form.agama} onChange={(e) => set(e.target.value)}>
          <option value="">Pilih</option>
          {AGAMA.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      );
    return <input type={k === "tanggal_lahir" ? "date" : "text"} value={form[k]} onChange={(e) => set(e.target.value)} />;
  };

  return (
    <div className="fa-wrap">
      {!buka ? (
        <button
          type="button"
          className="lihat-btn"
          onClick={() => {
            setBuka(true);
            muat();
          }}
        >
          Lihat Formulir Lengkap
        </button>
      ) : (
        <div className="fa-box">
          <div className="fa-head">
            <h3>Formulir Pendaftaran</h3>
            <div>
              {!edit && (
                <button type="button" className="lihat-btn" disabled={busy || !form} onClick={() => { setEdit(true); setMsg(null); }}>
                  Edit
                </button>
              )}
              {edit && (
                <>
                  <button type="button" className="lihat-btn" disabled={busy} onClick={simpan}>
                    {busy ? "Menyimpan..." : "Simpan"}
                  </button>
                  <button type="button" className="lihat-btn alt" disabled={busy} onClick={() => { setEdit(false); muat(); }}>
                    Batal
                  </button>
                </>
              )}
              <button type="button" className="lihat-btn alt" onClick={() => { setBuka(false); setEdit(false); }}>
                Tutup
              </button>
            </div>
          </div>

          {msg && <p className={`fa-msg ${msg.t}`}>{msg.s}</p>}
          {form && Object.keys(cekFormulir(form)).length > 0 && (
            <p className="fa-msg err">
              Formulir belum lengkap (kemungkinan akun lama yang mendaftar sebelum formulir lengkap ada). Siswa perlu membuka menu Formulir
              Pendaftaran, atau admin bisa melengkapinya lewat tombol Edit.
            </p>
          )}
          {busy && !form && <p>Memuat...</p>}

          {form &&
            GRUP.map((g) => (
              <section key={g.judul}>
                <h4>{g.judul}</h4>
                <dl className="fa-grid">
                  {g.keys.map((k) => (
                    <div key={k} className={k === "alamat" ? "fa-full" : ""}>
                      <dt>{LABEL[k]}</dt>
                      <dd>{edit ? input(k) : tampil(k)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}

          {form && (
            <section>
              <h4>Biaya Tes Seleksi</h4>
              {bayar ? (
                <dl className="fa-grid">
                  <div><dt>Status</dt><dd>{bayar.status}</dd></div>
                  <div><dt>Nominal</dt><dd>{rupiah(bayar.nominal)}</dd></div>
                  <div><dt>Metode</dt><dd>{bayar.metode.toUpperCase()}</dd></div>
                  <div><dt>Nama Pengirim</dt><dd>{bayar.nama_pengirim || "-"}</dd></div>
                  <div><dt>No. Pengirim</dt><dd>{bayar.no_pengirim || "-"}</dd></div>
                  <div><dt>No. Referensi</dt><dd>{bayar.no_referensi || "-"}</dd></div>
                </dl>
              ) : (
                <p>Belum ada bukti biaya tes.</p>
              )}
              <p className="fa-note">Verifikasi bukti dilakukan di menu Verifikasi.</p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
