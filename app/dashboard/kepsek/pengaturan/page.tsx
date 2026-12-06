"use client";

// Kepala Sekolah - Pengaturan: profil, akun, sistem pendaftaran, notifikasi, keamanan.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import KepsekAvatar from "../../../components/KepsekAvatar";
import {
  GearIcon,
  HomeIcon,
  LogoutIcon,
  SearchIcon,
  TrendIcon,
  UsersIcon,
} from "../../../components/Icons";
import { setSession, getSession } from "../../../lib/auth";
import { cekFoto, cekPasswordBaru, cekProfil, cekSistem, LOGOUT_PILIHAN } from "../../../lib/kepsek";
import { EVENT_PROFIL, useKepsekProfil } from "../../../lib/useKepsekProfil";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import "../../../styles/dashboard.css";
import "../../../styles/kepsek.css";

type Semua = {
  profil: { nama: string; nip: string; jabatan: string; email: string; foto: boolean };
  akun: { logout_menit: number; aktif: boolean };
  notif: { pendaftar: boolean; bayar: boolean };
  sistem: { mulai: string; selesai: string; maks: string };
  info: { versi: string; diperbarui: string; login_terakhir: string | null };
};
type Aktivitas = { jenis: "pendaftar" | "bayar"; teks: string; waktu: string };
type Tab = "akun" | "sistem" | "notif" | "keamanan";

const NAMA_HEADER = "Drs.Yanto Santoso";
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const BULAN_PANJANG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const p2 = (n: number) => String(n).padStart(2, "0");
const waktuLengkap = (iso: string | null) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "-" : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())} WIB`;
};
const tglPanjang = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${d} ${BULAN_PANJANG[m - 1]} ${y}`;
};
const lalu = (iso: string) => {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
};

const MENU = [
  { label: "Dashboard", icon: <HomeIcon size={34} />, href: "/dashboard/kepsek" },
  { label: "Data Pendaftar", icon: <UsersIcon size={30} />, href: "/dashboard/kepsek/pendaftar" },
  { label: "Laporan", icon: <TrendIcon size={30} />, href: "/dashboard/kepsek/laporan" },
  { label: "Pengaturan", icon: <GearIcon size={30} />, active: true },
];

const IconKartu = ({ d }: { d: string }) => (
  <span className="ps-ico">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  </span>
);
const D_USER = "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7";
const D_SHIELD = "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4";
const D_SLIDERS = "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4";
const D_INFO = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.01";
const D_BELL = "M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2zM10 21h4";
const D_LOCK = "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3";

type Notif = { teks: string; ok: boolean } | null;

export default function PengaturanKepsekPage() {
  const router = useRouter();
  const { session, logout } = useRoleGuard("kepsek");
  const profilHeader = useKepsekProfil(!!session, logout);

  const [tab, setTab] = useState<Tab>("akun");
  const [data, setData] = useState<Semua | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Notif>(null);

  // form profil
  const [nama, setNama] = useState("");
  const [nip, setNip] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [email, setEmail] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState("");
  const [profilErr, setProfilErr] = useState("");
  const fotoRef = useRef<HTMLInputElement>(null);

  // form sistem
  const [mulai, setMulai] = useState("");
  const [selesai, setSelesai] = useState("");
  const [maks, setMaks] = useState("");
  const [sistemErr, setSistemErr] = useState("");

  // form password
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulangi, setUlangi] = useState("");
  const [passErr, setPassErr] = useState("");

  const [aktivitas, setAktivitas] = useState<Aktivitas[] | null>(null);
  const [konfirmNonaktif, setKonfirmNonaktif] = useState(false);
  const [busy, setBusy] = useState("");

  const info = (teks: string, ok = true) => {
    setToast({ teks, ok });
    window.setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/kepsek/pengaturan", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login/kepsek");
        return;
      }
      const j: Semua & { error?: string } = await res.json();
      if (!res.ok) {
        setError(j.error ?? "Gagal memuat pengaturan.");
        return;
      }
      setData(j);
      setNama(j.profil.nama);
      setNip(j.profil.nip);
      setJabatan(j.profil.jabatan);
      setEmail(j.profil.email);
      setMulai(j.sistem.mulai);
      setSelesai(j.sistem.selesai);
      setMaks(j.sistem.maks);
      setError("");
    } catch {
      setError("Gagal memuat pengaturan. Pastikan project berjalan dan MySQL di Laragon sudah Start.");
    }
  }, [router]);

  const muatAktivitas = useCallback(async () => {
    try {
      const res = await fetch("/api/kepsek/notifikasi", { cache: "no-store" });
      if (res.ok) setAktivitas((await res.json()).daftar);
    } catch {
      /* diabaikan */
    }
  }, []);

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  useEffect(() => {
    if (session && tab === "notif") muatAktivitas();
  }, [session, tab, muatAktivitas, data?.notif.pendaftar, data?.notif.bayar]);

  useEffect(() => () => fotoPreview && URL.revokeObjectURL(fotoPreview), [fotoPreview]);

  if (!session) return null;

  async function kirim(url: string, method: string, body: unknown) {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401) {
      router.replace("/login/kepsek");
      return { ok: false, error: "Sesi habis." };
    }
    return { ok: res.ok, error: j.error as string | undefined };
  }

  function pilihFoto(f: File | null) {
    if (!f) return;
    const e = cekFoto(f.name, f.size);
    if (e) {
      setProfilErr(e);
      return;
    }
    setProfilErr("");
    setFotoFile(f);
    setFotoPreview(URL.createObjectURL(f));
  }

  async function simpanProfil() {
    const err = cekProfil({ nama, nip, jabatan, email });
    if (err) {
      setProfilErr(err);
      return;
    }
    setProfilErr("");
    setBusy("profil");
    try {
      const fd = new FormData();
      fd.set("nama", nama);
      fd.set("nip", nip);
      fd.set("jabatan", jabatan);
      fd.set("email", email);
      if (fotoFile) fd.set("foto", fotoFile);
      const res = await fetch("/api/kepsek/pengaturan/profil", { method: "POST", body: fd });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.replace("/login/kepsek");
        return;
      }
      if (!res.ok) {
        setProfilErr(j.error ?? "Gagal menyimpan profil.");
        return;
      }
      const s = getSession();
      if (s) setSession({ ...s, nama: j.nama, email: j.email });
      setFotoFile(null);
      setFotoPreview("");
      window.dispatchEvent(new Event(EVENT_PROFIL));
      await load();
      info("Profil berhasil disimpan.");
    } catch {
      setProfilErr("Gagal menyimpan profil. Coba lagi.");
    } finally {
      setBusy("");
    }
  }

  async function ubahLogout(menit: number) {
    setBusy("akun");
    const r = await kirim("/api/kepsek/pengaturan", "PUT", { bagian: "akun", logout_menit: menit });
    setBusy("");
    if (!r.ok) return info(r.error ?? "Gagal menyimpan.", false);
    setData((d) => (d ? { ...d, akun: { ...d.akun, logout_menit: menit } } : d));
    window.dispatchEvent(new Event(EVENT_PROFIL));
    info(`Logout otomatis diatur ${menit} menit.`);
  }

  async function nonaktifkan() {
    setBusy("akun");
    const r = await kirim("/api/kepsek/pengaturan", "PUT", { bagian: "akun", aktif: false });
    setBusy("");
    setKonfirmNonaktif(false);
    if (!r.ok) return info(r.error ?? "Gagal menyimpan.", false);
    logout();
  }

  async function ubahNotif(kunci: "pendaftar" | "bayar", nilai: boolean) {
    if (!data) return;
    const baruNotif = { ...data.notif, [kunci]: nilai };
    setData({ ...data, notif: baruNotif });
    const r = await kirim("/api/kepsek/pengaturan", "PUT", { bagian: "notif", ...baruNotif });
    if (!r.ok) {
      setData({ ...data });
      info(r.error ?? "Gagal menyimpan.", false);
    }
  }

  async function simpanSistem() {
    const err = cekSistem({ mulai, selesai, maks });
    if (err) {
      setSistemErr(err);
      return;
    }
    setSistemErr("");
    setBusy("sistem");
    const r = await kirim("/api/kepsek/pengaturan", "PUT", { bagian: "sistem", mulai, selesai, maks });
    setBusy("");
    if (!r.ok) {
      setSistemErr(r.error ?? "Gagal menyimpan pengaturan.");
      return;
    }
    await load();
    info("Pengaturan sistem berhasil disimpan.");
  }

  async function simpanPassword(e: React.FormEvent) {
    e.preventDefault();
    const err = cekPasswordBaru(lama, baru, ulangi);
    if (err) {
      setPassErr(err);
      return;
    }
    setPassErr("");
    setBusy("password");
    const r = await kirim("/api/kepsek/pengaturan/password", "POST", { lama, baru, ulangi });
    setBusy("");
    if (!r.ok) {
      setPassErr(r.error ?? "Gagal mengubah password.");
      return;
    }
    setLama("");
    setBaru("");
    setUlangi("");
    info("Password berhasil diubah. Gunakan password baru saat masuk berikutnya.");
  }

  const fotoTampil = fotoPreview || (data?.profil.foto ? `/api/kepsek/foto?v=${profilHeader?.v ?? 0}` : "");

  /* ---------------- bagian kartu ---------------- */
  const kartuProfil = (
    <section className="ps-card" aria-label="Informasi Profil">
      <header className="ps-card-head">
        <IconKartu d={D_USER} />
        <div>
          <h2>Informasi Profil</h2>
          <p>Data akun kepala sekolah</p>
        </div>
      </header>
      <div className="ps-profil">
        <div className="ps-foto">
          <div className="ps-foto-bulat">
            {fotoTampil ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotoTampil} alt="Foto profil" />
            ) : (
              <KepsekAvatar size={90} />
            )}
          </div>
          <input
            ref={fotoRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            hidden
            onChange={(e) => pilihFoto(e.target.files?.[0] ?? null)}
          />
          <button type="button" className="ps-btn-garis" onClick={() => fotoRef.current?.click()}>
            Ubah Foto
          </button>
          {fotoFile && <small className="ps-kecil">Foto baru: {fotoFile.name}. Klik Simpan Perubahan.</small>}
        </div>
        <div className="ps-form">
          <label htmlFor="ps-nama">Nama Lengkap</label>
          <input id="ps-nama" value={nama} maxLength={100} onChange={(e) => setNama(e.target.value)} />
          <label htmlFor="ps-nip">NIP</label>
          <input id="ps-nip" value={nip} inputMode="numeric" maxLength={30} onChange={(e) => setNip(e.target.value.replace(/[^0-9 ]/g, ""))} />
          <label htmlFor="ps-jab">Jabatan</label>
          <input id="ps-jab" value={jabatan} maxLength={60} onChange={(e) => setJabatan(e.target.value)} />
          <label htmlFor="ps-email">Email</label>
          <input id="ps-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </div>
      {profilErr && <p className="ps-err">{profilErr}</p>}
      <button type="button" className="ps-btn" disabled={busy === "profil"} onClick={simpanProfil}>
        {busy === "profil" ? "Menyimpan..." : "Simpan Perubahan"}
      </button>
      <p className="ps-kecil">Email ini juga dipakai untuk masuk (login) sebagai Kepala Sekolah.</p>
    </section>
  );

  const kartuAkun = (
    <section className="ps-card" aria-label="Pengaturan Akun">
      <header className="ps-card-head">
        <IconKartu d={D_SHIELD} />
        <div>
          <h2>Pengaturan Akun</h2>
          <p>Kelola keamanan akun Anda</p>
        </div>
      </header>
      <div className="ps-baris">
        <div>
          <strong>Ubah Password</strong>
          <small>Gunakan password yang kuat dan mudah diingat</small>
        </div>
        <button type="button" className="ps-btn-garis" onClick={() => setTab("keamanan")}>
          Ubah Password
        </button>
      </div>
      <div className="ps-baris">
        <div>
          <strong>Logout Otomatis</strong>
          <small>Keluar otomatis setelah tidak aktif</small>
        </div>
        <select
          className="ps-select"
          aria-label="Logout otomatis"
          value={data?.akun.logout_menit ?? 30}
          disabled={busy === "akun"}
          onChange={(e) => ubahLogout(Number(e.target.value))}
        >
          {LOGOUT_PILIHAN.map((m) => (
            <option key={m} value={m}>
              {m === 60 ? "1 Jam" : m === 120 ? "2 Jam" : `${m} Menit`}
            </option>
          ))}
        </select>
      </div>
      <div className="ps-baris">
        <div>
          <strong>Status Akun</strong>
          <small>Aktifkan atau nonaktifkan akun Anda</small>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={data?.akun.aktif ?? true}
          className={`ps-switch ${data?.akun.aktif ?? true ? "on" : ""}`}
          onClick={() => setKonfirmNonaktif(true)}
        >
          <i />
          <span>{data?.akun.aktif ?? true ? "Aktif" : "Nonaktif"}</span>
        </button>
      </div>
    </section>
  );

  const kartuSistem = (
    <section className="ps-card" aria-label="Pengaturan Sistem">
      <header className="ps-card-head">
        <IconKartu d={D_SLIDERS} />
        <div>
          <h2>Pengaturan Sistem</h2>
          <p>Atur konfigurasi umum sistem SPMB</p>
        </div>
      </header>
      <div className="ps-baris">
        <div>
          <strong>Periode Pendaftaran</strong>
          <small>Tentukan periode pendaftaran siswa baru</small>
        </div>
        <div className="ps-tgl">
          <input type="date" value={mulai} max={selesai || undefined} onChange={(e) => setMulai(e.target.value)} aria-label="Tanggal mulai" />
          <em>–</em>
          <input type="date" value={selesai} min={mulai || undefined} onChange={(e) => setSelesai(e.target.value)} aria-label="Tanggal selesai" />
        </div>
      </div>
      <div className="ps-baris">
        <div>
          <strong>Jumlah Peserta Maksimal</strong>
          <small>Batas maksimal pendaftar (opsional)</small>
        </div>
        <input
          className="ps-angka"
          type="number"
          min={1}
          max={100000}
          placeholder="Tanpa batas"
          value={maks}
          onChange={(e) => setMaks(e.target.value)}
          aria-label="Jumlah peserta maksimal"
        />
      </div>
      {mulai && selesai && (
        <p className="ps-kecil">
          Periode: {tglPanjang(mulai)} – {tglPanjang(selesai)}. Di luar periode ini calon siswa baru tidak bisa mengisi Data Diri. Kosongkan kedua tanggal untuk membuka pendaftaran tanpa batas waktu.
        </p>
      )}
      {sistemErr && <p className="ps-err">{sistemErr}</p>}
      <button type="button" className="ps-btn" disabled={busy === "sistem"} onClick={simpanSistem}>
        {busy === "sistem" ? "Menyimpan..." : "Simpan Pengaturan"}
      </button>
    </section>
  );

  const kartuInfo = (
    <section className="ps-card" aria-label="Informasi Sistem">
      <header className="ps-card-head">
        <IconKartu d={D_INFO} />
        <div>
          <h2>Informasi Sistem</h2>
          <p>Detail informasi aplikasi</p>
        </div>
      </header>
      <dl className="ps-info">
        <dt>Versi Aplikasi</dt>
        <dd>{data?.info.versi ?? "-"}</dd>
        <dt>Terakhir Diperbarui</dt>
        <dd>{waktuLengkap(data?.info.diperbarui ?? null)}</dd>
        <dt>Dikembangkan Oleh</dt>
        <dd>Tim Pengembang SPMB</dd>
      </dl>
    </section>
  );

  const kartuNotif = (
    <section className="ps-card" aria-label="Pengaturan Notifikasi">
      <header className="ps-card-head">
        <IconKartu d={D_BELL} />
        <div>
          <h2>Pengaturan Notifikasi</h2>
          <p>Pilih aktivitas yang ingin dipantau</p>
        </div>
      </header>
      {(
        [
          ["pendaftar", "Pendaftar Baru", "Tampilkan saat ada siswa yang baru mengisi Data Diri"],
          ["bayar", "Pembayaran Masuk", "Tampilkan saat ada pembayaran formulir yang dikirim siswa"],
        ] as const
      ).map(([k, judul, ket]) => (
        <div className="ps-baris" key={k}>
          <div>
            <strong>{judul}</strong>
            <small>{ket}</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data?.notif[k] ?? true}
            className={`ps-switch ${data?.notif[k] ?? true ? "on" : ""}`}
            onClick={() => ubahNotif(k, !(data?.notif[k] ?? true))}
          >
            <i />
            <span>{data?.notif[k] ?? true ? "Aktif" : "Mati"}</span>
          </button>
        </div>
      ))}
    </section>
  );

  const kartuAktivitas = (
    <section className="ps-card" aria-label="Aktivitas terbaru">
      <header className="ps-card-head">
        <IconKartu d={D_BELL} />
        <div>
          <h2>Aktivitas Terbaru</h2>
          <p>Mengikuti pilihan notifikasi di samping</p>
        </div>
      </header>
      {!aktivitas && <p className="ps-kecil">Memuat...</p>}
      {aktivitas && aktivitas.length === 0 && <p className="ps-kecil">Belum ada aktivitas, atau semua notifikasi dimatikan.</p>}
      <ul className="ps-akt">
        {(aktivitas ?? []).map((a, i) => (
          <li key={i}>
            <span className={a.jenis}>{a.jenis === "pendaftar" ? "Pendaftar" : "Pembayaran"}</span>
            <p>{a.teks}</p>
            <small>{lalu(a.waktu)}</small>
          </li>
        ))}
      </ul>
    </section>
  );

  const kartuPassword = (
    <section className="ps-card" aria-label="Ubah Password">
      <header className="ps-card-head">
        <IconKartu d={D_LOCK} />
        <div>
          <h2>Ubah Password</h2>
          <p>Minimal 8 karakter, berisi huruf dan angka</p>
        </div>
      </header>
      <form className="ps-form ps-form-pass" onSubmit={simpanPassword} noValidate>
        <label htmlFor="ps-lama">Password Lama</label>
        <input id="ps-lama" type="password" autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} />
        <label htmlFor="ps-baru">Password Baru</label>
        <input id="ps-baru" type="password" autoComplete="new-password" value={baru} onChange={(e) => setBaru(e.target.value)} />
        <label htmlFor="ps-ulang">Ulangi Password Baru</label>
        <input id="ps-ulang" type="password" autoComplete="new-password" value={ulangi} onChange={(e) => setUlangi(e.target.value)} />
        {passErr && <p className="ps-err">{passErr}</p>}
        <button type="submit" className="ps-btn" disabled={busy === "password"}>
          {busy === "password" ? "Menyimpan..." : "Simpan Password"}
        </button>
      </form>
    </section>
  );

  const kartuSesi = (
    <section className="ps-card" aria-label="Informasi Keamanan">
      <header className="ps-card-head">
        <IconKartu d={D_SHIELD} />
        <div>
          <h2>Keamanan Akun</h2>
          <p>Aktivitas masuk akun Anda</p>
        </div>
      </header>
      <dl className="ps-info">
        <dt>Login Terakhir</dt>
        <dd>{waktuLengkap(data?.info.login_terakhir ?? null)}</dd>
        <dt>Logout Otomatis</dt>
        <dd>
          {data?.akun.logout_menit === 60 ? "1 Jam" : data?.akun.logout_menit === 120 ? "2 Jam" : `${data?.akun.logout_menit ?? 30} Menit`} tanpa aktivitas
        </dd>
        <dt>Email Login</dt>
        <dd>{data?.profil.email ?? "-"}</dd>
      </dl>
      <button type="button" className="ps-btn-garis ps-keluar" onClick={logout}>
        Keluar Sekarang
      </button>
    </section>
  );

  const TABS: { id: Tab; label: string; d: string }[] = [
    { id: "akun", label: "Akun & Profil", d: D_USER },
    { id: "sistem", label: "Pengaturan Sistem", d: D_SLIDERS },
    { id: "notif", label: "Notifikasi", d: D_BELL },
    { id: "keamanan", label: "Keamanan", d: D_LOCK },
  ];

  return (
    <div className="kp kp-kepsek">
      <aside className="kp-side">
        <div className="kp-logo">SPMB</div>
        <nav className="kp-nav">
          {MENU.map((m) => (
            <button
              key={m.label}
              type="button"
              className={m.active ? "active" : ""}
              aria-current={m.active ? "page" : undefined}
              onClick={() => m.href && router.push(m.href)}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
          <button type="button" onClick={logout} className="kp-out">
            <LogoutIcon size={30} />
            <span>Keluar</span>
          </button>
        </nav>
      </aside>

      <section className="kp-main">
        <div className="kp-top">
          <label className="kp-search">
            <SearchIcon size={28} />
            <input type="search" placeholder="Cari informasi..." aria-label="Cari informasi" />
          </label>
          <div className="kp-profile">
            <span className="kp-avatar">
              <KepsekAvatar foto={profilHeader?.foto} v={profilHeader?.v} />
            </span>
            <div>
              <strong>{profilHeader?.nama ?? NAMA_HEADER}</strong>
              <small>{profilHeader?.jabatan ?? "Kepala Sekolah"}</small>
            </div>
          </div>
        </div>

        <div className="ps-head">
          <span className="ps-head-ico">
            <GearIcon size={52} />
          </span>
          <div>
            <h1>Pengaturan</h1>
            <p>Kelola pengaturan sistem sesuai kebutuhan sekolah</p>
          </div>
        </div>

        {error && <p className="kd-err">{error}</p>}
        {toast && (
          <p className={`ps-toast ${toast.ok ? "" : "err"}`} role="status" onClick={() => setToast(null)}>
            {toast.teks}
          </p>
        )}

        <div className="ps-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={t.d} />
              </svg>
              {t.label}
            </button>
          ))}
        </div>

        {!data && !error && <p className="ps-memuat">Memuat pengaturan...</p>}
        {data && (
          <div className="ps-grid">
            {tab === "akun" && (
              <>
                {kartuProfil}
                {kartuAkun}
                {kartuSistem}
                {kartuInfo}
              </>
            )}
            {tab === "sistem" && (
              <>
                {kartuSistem}
                {kartuInfo}
              </>
            )}
            {tab === "notif" && (
              <>
                {kartuNotif}
                {kartuAktivitas}
              </>
            )}
            {tab === "keamanan" && (
              <>
                {kartuPassword}
                {kartuSesi}
              </>
            )}
          </div>
        )}
      </section>

      {konfirmNonaktif && data && (
        <div className="modal-bg" role="presentation" onClick={() => busy !== "akun" && setKonfirmNonaktif(false)}>
          <div className="modal kd-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {data.akun.aktif ? (
              <>
                <h2>Nonaktifkan akun?</h2>
                <p className="kd-note">
                  Kamu akan langsung keluar dan tidak bisa masuk lagi sebagai Kepala Sekolah sampai akun diaktifkan kembali oleh pengelola sistem (lewat database).
                </p>
                <div className="ps-aksi-modal">
                  <button type="button" className="ps-btn-garis" onClick={() => setKonfirmNonaktif(false)}>
                    Batal
                  </button>
                  <button type="button" className="ps-btn ps-merah" disabled={busy === "akun"} onClick={nonaktifkan}>
                    Ya, Nonaktifkan
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>Akun sudah nonaktif</h2>
                <button type="button" className="kd-close" onClick={() => setKonfirmNonaktif(false)}>
                  Tutup
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
