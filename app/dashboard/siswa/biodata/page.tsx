"use client";

// Formulir Pendaftaran = biodata lengkap + lampiran biaya tes seleksi (Rp 200.000).
// Seleksi terbuka setelah admin memverifikasi bukti biaya tes.
import { Briefcase, CalendarDays, MapPin, Phone, School, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, CloudUpload, DiamondGrid, GradCap, HouseUser, IdCard, PersonFill, SaveIcon } from "../../../components/FormIcons";
import { UserIcon } from "../../../components/Icons";
import SiswaSidebar from "../../../components/SiswaSidebar";
import {
  BUKTI_MAX,
  METODE,
  NAMA_TIPE,
  TANGGAL_MAX,
  TANGGAL_MIN,
  cekBukti,
  cekNamaPengirim,
  cekNoPengirim,
  cekRef,
  cekTanggal,
  rupiah,
  type Metode,
} from "../../../lib/pembayaran";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import {
  AGAMA,
  FORMULIR_KOSONG,
  IJAZAH_MAX,
  JENIS_KELAMIN,
  JURUSAN,
  cekFormulir,
  cekIjazah,
  cekJurusan,
  cekNama,
  cekNik,
  cekNisn,
  type Formulir,
} from "../../../lib/validasi";
import "../../../styles/biodata.css";
import "../../../styles/siswa.css";
import "../../../styles/formulir.css";

type Core = { nama: string; jurusan: string; nik: string; nisn: string };
type Bayar = { metode: string; nama: string; no: string; ref: string; tgl: string };
type Form = Core & Formulir;
type Key = keyof Core | keyof Formulir | "ijazah" | "metode" | "pnama" | "pno" | "pref" | "ptgl" | "bukti";
type Errors = Partial<Record<Key, string>>;
type PembayaranTes = { metode: string; tipe: string; nominal: number; status: "menunggu" | "terverifikasi" | "ditolak"; tanggal_bayar: string } | null;

const FORM_AWAL: Form = { nama: "", jurusan: "", nik: "", nisn: "", ...FORMULIR_KOSONG };
const BAYAR_AWAL: Bayar = { metode: "", nama: "", no: "", ref: "", tgl: "" };
const STATUS_TES = { menunggu: "Menunggu verifikasi admin", terverifikasi: "Terverifikasi", ditolak: "Ditolak - kirim ulang bukti" } as const;

function validate(f: Form, ijazah: File | null, adaIjazah: boolean, perluBayar: boolean, b: Bayar, bukti: File | null): Errors {
  const e: Errors = {};
  const put = (k: Key, m: string | null) => {
    if (m) e[k] = m;
  };
  put("nama", cekNama(f.nama));
  put("jurusan", cekJurusan(f.jurusan));
  put("nik", cekNik(f.nik));
  put("nisn", cekNisn(f.nisn));
  Object.assign(e, cekFormulir(f));

  if (ijazah) put("ijazah", cekIjazah(ijazah.name, ijazah.size));
  else if (!adaIjazah) e.ijazah = "Ijazah/Surat Keterangan Lulus wajib diunggah.";

  if (perluBayar) {
    const m = METODE.find((x) => x.id === b.metode);
    if (!m) e.metode = "Pilih metode pembayaran biaya tes.";
    else put("pno", cekNoPengirim(m.tipe, b.no));
    put("pnama", cekNamaPengirim(b.nama));
    put("pref", cekRef(b.ref));
    put("ptgl", cekTanggal(b.tgl));
    if (!bukti) e.bukti = "Bukti pembayaran biaya tes wajib diunggah.";
    else put("bukti", cekBukti(bukti.name, bukti.size));
  }
  return e;
}

function Field({ id, label, icon, error, children }: { id: string; label: string; icon: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <div className="bd-group">
      <label htmlFor={id} className="bd-label">
        {label}
      </label>
      <div className={`bd-field ${error ? "invalid" : ""}`}>
        <span className="bd-ficon">{icon}</span>
        {children}
      </div>
      {error && <p className="bd-err">{error}</p>}
    </div>
  );
}

function Logo({ m }: { m: Metode }) {
  const [gagal, setGagal] = useState(false);
  if (gagal)
    return (
      <span className="fm-word" style={{ color: m.warna }}>
        {m.nama}
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/images/bank/${m.id}.png`} alt={m.nama} className="fm-logo" onError={() => setGagal(true)} />;
}

export default function FormulirPage() {
  const router = useRouter();
  const { session, logout } = useRoleGuard("siswa");

  const [form, setForm] = useState<Form>(FORM_AWAL);
  const [ijazah, setIjazah] = useState<File | null>(null);
  const [savedFile, setSavedFile] = useState<string | null>(null);
  const [bayar, setBayar] = useState<Bayar>(BAYAR_AWAL);
  const [bukti, setBukti] = useState<File | null>(null);
  const [tes, setTes] = useState<PembayaranTes>(null);
  const [biayaTes, setBiayaTes] = useState(200000);
  const [editing, setEditing] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Key, boolean>>>({});
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!session) return;
    let batal = false;
    (async () => {
      try {
        const res = await fetch("/api/biodata", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login/siswa");
          return;
        }
        const data = await res.json();
        if (batal) return;
        if (!res.ok) {
          setMsg({ type: "error", text: data.error ?? "Gagal memuat data." });
        } else {
          setBiayaTes(data.biayaTes ?? 200000);
          setTes(data.pembayaranTes ?? null);
          if (data.biodata) {
            const b = data.biodata;
            const f = { nama: b.nama, jurusan: b.jurusan, nik: b.nik, nisn: b.nisn } as Form;
            for (const k of Object.keys(FORMULIR_KOSONG) as (keyof Formulir)[]) f[k] = b[k] ?? "";
            setForm(f);
            setSavedFile(b.ijazah_nama_asli);
            // Data lama yang belum lengkap, atau bukti bayar ditolak -> langsung bisa diisi
            const lengkap = Object.keys(cekFormulir(f)).length === 0 && data.pembayaranTes && data.pembayaranTes.status !== "ditolak";
            setEditing(!lengkap);
          } else {
            setForm((f) => ({ ...f, nama: data.akun.nama }));
            setBayar((b) => ({ ...b, nama: data.akun.nama }));
          }
        }
      } catch {
        if (!batal) setMsg({ type: "error", text: "Gagal memuat data. Pastikan MySQL di Laragon sudah Start." });
      } finally {
        if (!batal) setLoaded(true);
      }
    })();
    return () => {
      batal = true;
    };
  }, [session, router]);

  if (!session) return null;

  const perluBayar = !tes || tes.status === "ditolak";
  const errors = validate(form, ijazah, !!savedFile, perluBayar, bayar, bukti);
  const show = (k: Key) => (touched[k] || submitted ? errors[k] : undefined);
  const blur = (k: Key) => () => setTouched((t) => ({ ...t, [k]: true }));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setMsg(null);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const setB = (k: keyof Bayar, v: string) => {
    setMsg(null);
    setBayar((b) => ({ ...b, [k]: v }));
  };
  const metode = METODE.find((m) => m.id === bayar.metode) ?? null;
  const disabled = !editing || saving;

  async function salin(teks: string) {
    try {
      await navigator.clipboard.writeText(teks);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* abaikan */
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setMsg(null);
    if (Object.keys(errors).length > 0) {
      setMsg({ type: "error", text: "Lengkapi semua data yang ditandai merah dulu ya." });
      const first = document.querySelector(".bd-field.invalid, .bd-drop.invalid, .fm-metode.invalid");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(form)) fd.set(k, String(v).trim());
      if (ijazah) fd.set("ijazah", ijazah);
      if (perluBayar) {
        fd.set("metode", bayar.metode);
        fd.set("nama_pengirim", bayar.nama.trim());
        fd.set("no_pengirim", bayar.no.trim());
        fd.set("no_referensi", bayar.ref.trim());
        fd.set("tanggal", bayar.tgl);
        if (bukti) fd.set("bukti", bukti);
      }

      const res = await fetch("/api/biodata", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.replace("/login/siswa");
        return;
      }
      if (!res.ok) {
        setMsg({ type: "error", text: data.error ?? "Gagal menyimpan data." });
        return;
      }
      setSavedFile(data.ijazah_nama_asli);
      setIjazah(null);
      setBukti(null);
      if (perluBayar && metode) setTes({ metode: metode.id, tipe: metode.tipe, nominal: biayaTes, status: "menunggu", tanggal_bayar: bayar.tgl });
      setEditing(false);
      setSubmitted(false);
      setTouched({});
      setMsg({ type: "ok", text: "Formulir berhasil dikirim. Menunggu verifikasi bukti biaya tes oleh admin, setelah itu menu Seleksi terbuka." });
    } catch {
      setMsg({ type: "error", text: "Gagal menyimpan. Pastikan MySQL di Laragon sudah Start." });
    } finally {
      setSaving(false);
    }
  }

  const grup = (judul: string, tipe: Metode["tipe"]) => (
    <div className="fm-grup">
      <h4>{judul}</h4>
      <div className="fm-opsi">
        {METODE.filter((m) => m.tipe === tipe).map((m) => (
          <button
            key={m.id}
            type="button"
            className={`fm-opt ${bayar.metode === m.id ? "on" : ""}`}
            onClick={() => {
              setB("metode", m.id);
              setTouched((t) => ({ ...t, metode: true }));
              setCopied(false);
            }}
            disabled={disabled}
            aria-pressed={bayar.metode === m.id}
          >
            <Logo m={m} />
          </button>
        ))}
      </div>
    </div>
  );

  const dropFile = (file: File | null, tersimpan: string | null, pilih: (f: File | null) => void, id: string, label: string, ket: string, key: Key, nonaktif: boolean) => (
    <div className="bd-group fm-full">
      <span className="bd-label">{label}</span>
      <label
        htmlFor={id}
        className={`bd-drop ${drag ? "drag" : ""} ${show(key) ? "invalid" : ""} ${nonaktif ? "off" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!nonaktif && e.dataTransfer.files[0]) pilih(e.dataTransfer.files[0]);
        }}
      >
        <CloudUpload size={62} />
        {file ? (
          <>
            <strong>{file.name}</strong>
            <small>{(file.size / 1024 / 1024).toFixed(2)} MB - siap dikirim</small>
          </>
        ) : tersimpan ? (
          <>
            <strong>Tersimpan: {tersimpan}</strong>
            <small>{editing ? "Pilih untuk mengganti dokumen" : "Pilih Ubah Data untuk mengganti dokumen"}</small>
          </>
        ) : (
          <>
            <span>{ket}</span>
            <small>Ukuran maksimum {(id === "ijazah" ? IJAZAH_MAX : BUKTI_MAX) / 1024 / 1024} MB</small>
          </>
        )}
      </label>
      <input
        id={id}
        type="file"
        className="sr-only"
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        disabled={nonaktif}
        onChange={(e) => {
          setMsg(null);
          pilih(e.target.files?.[0] ?? null);
          setTouched((t) => ({ ...t, [key]: true }));
        }}
      />
      {show(key) && <p className="bd-err">{show(key)}</p>}
    </div>
  );

  const tf = (k: keyof Formulir, label: string, icon: React.ReactNode, ph: string, extra?: { type?: string; inputMode?: "numeric" | "tel"; max?: number; digits?: boolean; maxLength?: number; min?: string; maxAttr?: string }) => (
    <Field id={k} label={label} icon={icon} error={show(k)}>
      <input
        id={k}
        type={extra?.type ?? "text"}
        inputMode={extra?.inputMode}
        placeholder={ph}
        value={form[k]}
        min={extra?.min}
        max={extra?.maxAttr}
        maxLength={extra?.maxLength}
        onChange={(e) => set(k, extra?.digits ? e.target.value.replace(/\D/g, "").slice(0, extra.max) : e.target.value)}
        onBlur={blur(k)}
        disabled={disabled}
      />
    </Field>
  );
  const sel = (k: keyof Formulir, label: string, icon: React.ReactNode, ph: string, opsi: { v: string; t: string }[]) => (
    <Field id={k} label={label} icon={icon} error={show(k)}>
      <select id={k} value={form[k]} onChange={(e) => set(k, e.target.value)} onBlur={blur(k)} disabled={disabled} className={form[k] ? "" : "kosong"}>
        <option value="">{ph}</option>
        {opsi.map((o) => (
          <option key={o.v} value={o.v}>
            {o.t}
          </option>
        ))}
      </select>
      <span className="bd-chev">
        <ChevronDown size={44} />
      </span>
    </Field>
  );

  const thn = new Date().getFullYear();

  return (
    <div className="bd biodata-page">
      <SiswaSidebar active="biodata" onLogout={logout} />

      <main className="bd-main">
        <div className="bd-user">
          <span className="bd-avatar">
            <UserIcon size={34} />
          </span>
          <div>
            <strong>{session.nama}</strong>
            <small>{session.email}</small>
          </div>
        </div>

        <header className="bd-head">
          <HouseUser size={44} />
          <div>
            <h1>Formulir Pendaftaran</h1>
            <p>Lengkapi data diri sesuai dokumen resmi, lalu kirim bukti biaya tes seleksi. Seleksi dibuka setelah admin memverifikasi.</p>
          </div>
        </header>

        <form className="bd-card" onSubmit={handleSubmit} noValidate>
          <div className="bd-card-head">
            <span className="bd-badge">
              <PersonFill size={44} />
            </span>
            <div>
              <h2>Data Pribadi</h2>
              <p>Pastikan setiap informasi sesuai dengan dokumen resmi.</p>
            </div>
            <button type="button" className="bd-edit" onClick={() => { setEditing(true); setMsg(null); }} disabled={editing || !loaded}>
              Ubah Data
            </button>
          </div>

          <Field id="nama" label="Nama Lengkap" icon={<PersonFill size={50} />} error={show("nama")}>
            <input id="nama" type="text" placeholder="Contoh: Satria Putra" value={form.nama} onChange={(e) => set("nama", e.target.value)} onBlur={blur("nama")} disabled={disabled} autoComplete="name" />
          </Field>

          <Field id="jurusan" label="Pilih Jurusan" icon={<DiamondGrid size={46} />} error={show("jurusan")}>
            <select id="jurusan" value={form.jurusan} onChange={(e) => set("jurusan", e.target.value)} onBlur={blur("jurusan")} disabled={disabled} className={form.jurusan ? "" : "kosong"}>
              <option value="">Pilih jurusan</option>
              {JURUSAN.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
            <span className="bd-chev">
              <ChevronDown size={44} />
            </span>
          </Field>

          <Field id="nik" label="NIK" icon={<IdCard size={50} />} error={show("nik")}>
            <input id="nik" type="text" inputMode="numeric" placeholder="16 digit" value={form.nik} onChange={(e) => set("nik", e.target.value.replace(/\D/g, "").slice(0, 16))} onBlur={blur("nik")} disabled={disabled} />
          </Field>

          <Field id="nisn" label="NISN" icon={<GradCap size={50} />} error={show("nisn")}>
            <input id="nisn" type="text" inputMode="numeric" placeholder="10 digit" value={form.nisn} onChange={(e) => set("nisn", e.target.value.replace(/\D/g, "").slice(0, 10))} onBlur={blur("nisn")} disabled={disabled} />
          </Field>

          {sel("jenis_kelamin", "Jenis Kelamin", <Users size={19} />, "Pilih jenis kelamin", JENIS_KELAMIN.map((j) => ({ v: j.v, t: j.t })))}
          {tf("tempat_lahir", "Tempat Lahir", <MapPin size={19} />, "Contoh: Bandung")}
          {tf("tanggal_lahir", "Tanggal Lahir", <CalendarDays size={19} />, "", { type: "date", maxAttr: `${thn - 11}-12-31`, min: `${thn - 25}-01-01` })}
          {sel("agama", "Agama", <Users size={19} />, "Pilih agama", AGAMA.map((a) => ({ v: a, t: a })))}
          {tf("no_hp", "Nomor HP / WhatsApp", <Phone size={19} />, "Contoh: 081234567890", { inputMode: "numeric", digits: true, max: 14 })}

          <h3 className="fm-sec fm-full">Alamat Tempat Tinggal</h3>
          <div className="fm-full">{tf("alamat", "Alamat Lengkap (jalan, RT/RW)", <MapPin size={19} />, "Contoh: Jl. Melati No. 5, RT 02/RW 03", { maxLength: 255 })}</div>
          {tf("kelurahan", "Kelurahan / Desa (opsional)", <MapPin size={19} />, "Contoh: Sukamaju", { maxLength: 80 })}
          {tf("kecamatan", "Kecamatan", <MapPin size={19} />, "Contoh: Cibeunying", { maxLength: 80 })}
          {tf("kota", "Kota / Kabupaten", <MapPin size={19} />, "Contoh: Kota Bandung", { maxLength: 80 })}
          {tf("provinsi", "Provinsi", <MapPin size={19} />, "Contoh: Jawa Barat", { maxLength: 80 })}
          {tf("kode_pos", "Kode Pos (opsional)", <MapPin size={19} />, "5 digit", { inputMode: "numeric", digits: true, max: 5 })}

          <h3 className="fm-sec fm-full">Asal Sekolah</h3>
          {tf("asal_sekolah", "Asal Sekolah (SMP/MTs)", <School size={19} />, "Contoh: SMP Negeri 1 Bandung", { maxLength: 100 })}
          {tf("tahun_lulus", "Tahun Lulus", <CalendarDays size={19} />, "Contoh: " + thn, { inputMode: "numeric", digits: true, max: 4 })}
          {dropFile(ijazah, savedFile, setIjazah, "ijazah", "Ijazah atau Surat Keterangan Lulus", "Pilih dokumen ijazah (PDF, JPG, atau PNG)", "ijazah", disabled)}

          <h3 className="fm-sec fm-full">Data Orang Tua / Wali</h3>
          {tf("nama_ayah", "Nama Ayah", <PersonFill size={50} />, "Nama lengkap ayah / wali")}
          {tf("pekerjaan_ayah", "Pekerjaan Ayah", <Briefcase size={19} />, "Contoh: Wiraswasta", { maxLength: 60 })}
          {tf("nama_ibu", "Nama Ibu", <PersonFill size={50} />, "Nama lengkap ibu / wali")}
          {tf("pekerjaan_ibu", "Pekerjaan Ibu", <Briefcase size={19} />, "Contoh: Ibu rumah tangga", { maxLength: 60 })}
          {tf("no_hp_ortu", "Nomor HP Orang Tua / Wali", <Phone size={19} />, "Contoh: 081234567890", { inputMode: "numeric", digits: true, max: 14 })}

          {/* ===== Lampiran biaya tes ===== */}
          <h3 className="fm-sec fm-full">Lampiran: Biaya Tes Seleksi</h3>
          <div className="fm-lampiran fm-full">
            <div className="fm-tagihan">
              <div>
                <small>Biaya tes seleksi</small>
                <b>{rupiah(biayaTes)}</b>
              </div>
              <p>
                Bayar biaya tes seleksi, unggah bukti pembayarannya, lalu kirim formulir. Admin akan memeriksa bukti pembayaranmu, dan{" "}
                <b>seleksi terbuka setelah bukti diverifikasi</b>. Biaya jurusan ditagih nanti setelah kamu dinyatakan lulus.
              </p>
            </div>

            {!perluBayar && tes ? (
              <div className={`fm-status ${tes.status}`}>
                <b>Bukti biaya tes: {STATUS_TES[tes.status]}</b>
                <span>
                  Dibayar lewat {METODE.find((m) => m.id === tes.metode)?.nama ?? tes.metode.toUpperCase()} - {rupiah(tes.nominal)}
                </span>
              </div>
            ) : (
              <>
                {tes?.status === "ditolak" && (
                  <p className="bd-msg error">Bukti pembayaran sebelumnya ditolak admin. Periksa kembali lalu kirim bukti yang baru.</p>
                )}
                <div className={`fm-metode ${show("metode") ? "invalid" : ""}`}>
                  <span className="bd-label">Pilih Metode Pembayaran</span>
                  {grup("Transfer Bank", "bank")}
                  {grup("E-Wallet", "ewallet")}
                  {grup("QRIS", "qris")}
                  {show("metode") && <p className="bd-err">{show("metode")}</p>}
                </div>

                {metode && (
                  <>
                    {metode.tipe === "qris" && metode.qr ? (
                      <div className="fm-tujuan fm-qris">
                        <small>Pindai kode QRIS dengan aplikasi bank atau dompet digital</small>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={metode.qr} alt="Kode QRIS pembayaran" />
                        <a href={metode.qr} download="qris-spmb.jpg">
                          Unduh Kode QR
                        </a>
                        <small>a.n. {metode.atasNama}</small>
                        <small>
                          Nominal tepat: <b>{rupiah(biayaTes)}</b>
                        </small>
                      </div>
                    ) : (
                      <div className="fm-tujuan">
                        <small>{metode.tipe === "bank" ? `Transfer ke rekening ${metode.nama}` : `Kirim ke ${metode.nama}`}</small>
                        <div>
                          <strong>{metode.tujuan}</strong>
                          <button type="button" onClick={() => salin(metode.tujuan)}>
                            {copied ? "Tersalin" : "Salin"}
                          </button>
                        </div>
                        <small>a.n. {metode.atasNama}</small>
                        <small>
                          Nominal tepat: <b>{rupiah(biayaTes)}</b> ({NAMA_TIPE[metode.tipe]})
                        </small>
                      </div>
                    )}

                    <Field id="pnama" label={metode.tipe === "bank" ? "Nama Pemilik Rekening Pengirim" : "Nama Pengirim"} icon={<PersonFill size={50} />} error={show("pnama")}>
                      <input id="pnama" type="text" placeholder="Sesuai nama di aplikasi/rekening" value={bayar.nama} onChange={(e) => setB("nama", e.target.value)} onBlur={blur("pnama")} disabled={disabled} />
                    </Field>
                    {metode.tipe !== "qris" && (
                      <Field id="pno" label={metode.tipe === "bank" ? "Nomor Rekening Pengirim" : `Nomor HP ${metode.nama} Pengirim`} icon={<Phone size={19} />} error={show("pno")}>
                        <input
                          id="pno"
                          type="text"
                          inputMode="numeric"
                          placeholder={metode.tipe === "bank" ? "Contoh: 1234567890" : "Contoh: 081234567890"}
                          value={bayar.no}
                          onChange={(e) => setB("no", e.target.value.replace(/\D/g, "").slice(0, metode.tipe === "bank" ? 20 : 14))}
                          onBlur={blur("pno")}
                          disabled={disabled}
                        />
                      </Field>
                    )}
                    <Field id="ptgl" label="Tanggal Pembayaran" icon={<CalendarDays size={19} />} error={show("ptgl")}>
                      <input id="ptgl" type="date" value={bayar.tgl} min={TANGGAL_MIN()} max={TANGGAL_MAX()} onChange={(e) => setB("tgl", e.target.value)} onBlur={blur("ptgl")} disabled={disabled} />
                    </Field>
                    <Field id="pref" label="No. Referensi / ID Transaksi (opsional)" icon={<IdCard size={50} />} error={show("pref")}>
                      <input id="pref" type="text" maxLength={40} value={bayar.ref} onChange={(e) => setB("ref", e.target.value)} onBlur={blur("pref")} disabled={disabled} />
                    </Field>
                  </>
                )}

                {dropFile(bukti, null, setBukti, "bukti", "Bukti Pembayaran Biaya Tes", "Pilih bukti pembayaran (PDF, JPG, atau PNG)", "bukti", disabled)}
              </>
            )}
          </div>

          {msg && (
            <p className={`bd-msg ${msg.type}`} role="status">
              {msg.text}
            </p>
          )}

          <button type="submit" className="bd-save" disabled={disabled}>
            <SaveIcon size={44} />
            <span>{saving ? "Mengirim..." : "Kirim Formulir"}</span>
          </button>
        </form>
      </main>
    </div>
  );
}
