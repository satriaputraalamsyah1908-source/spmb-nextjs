"use client";

// Kepala Sekolah - Laporan Pembayaran: HANYA MELIHAT (tidak ada verifikasi / ubah / hapus).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircleIcon,
  ClockIcon,
  GearIcon,
  HomeIcon,
  LogoutIcon,
  SearchIcon,
  TrendIcon,
  UsersIcon,
  XCircleIcon,
} from "../../../components/Icons";
import { METODE, NAMA_TIPE, rupiah } from "../../../lib/pembayaran";
import KepsekAvatar from "../../../components/KepsekAvatar";
import { useKepsekProfil } from "../../../lib/useKepsekProfil";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import "../../../styles/dashboard.css";
import "../../../styles/kepsek.css";

type StatusBayar = "menunggu" | "terverifikasi" | "ditolak";
type Row = {
  id: number;
  biodata_id: number | null;
  daftar_pada: string | null;
  nama: string;
  nisn: string | null;
  jurusan: string | null;
  email: string;
  metode: string;
  tipe: "bank" | "ewallet" | "qris";
  nominal: number;
  nama_pengirim: string;
  no_pengirim: string;
  no_referensi: string | null;
  tanggal_bayar: string;
  dibuat_pada: string;
  status: StatusBayar;
};

const NAMA_HEADER = "Drs.Yanto Santoso"; // sama dengan dashboard Kepala Sekolah
const TAG: Record<StatusBayar, { text: string; cls: string }> = {
  terverifikasi: { text: "Berhasil", cls: "diterima" },
  menunggu: { text: "Menunggu", cls: "proses" },
  ditolak: { text: "Ditolak", cls: "belum" },
};
const PAGE = 5;
const REFRESH_MS = 15000;

const namaMetode = (id: string) => METODE.find((m) => m.id === id)?.nama ?? id.toUpperCase();
const noPendaftar = (r: Row) =>
  r.biodata_id && r.daftar_pada
    ? `SPMB${new Date(r.daftar_pada).getFullYear() % 100 || 26}${String(r.biodata_id).padStart(6, "0")}`
    : "-";
const nomor = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const tglTampil = (ymd: string) => ymd.split("-").reverse().join("/");
const waktu = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return Number.isNaN(d.getTime()) ? "-" : `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const MENU = [
  { label: "Dashboard", icon: <HomeIcon size={34} />, href: "/dashboard/kepsek" },
  { label: "Data Pendaftar", icon: <UsersIcon size={30} />, href: "/dashboard/kepsek/pendaftar" },
  { label: "Laporan", icon: <TrendIcon size={30} />, active: true },
  { label: "Pengaturan", icon: <GearIcon size={30} />, href: "/dashboard/kepsek/pengaturan" },
];

const DatabaseIcon = () => (
  <svg width="70" height="70" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <ellipse cx="12" cy="5.5" rx="8" ry="3" />
    <path d="M4 8.5c0 1.7 3.6 3 8 3s8-1.3 8-3v3c0 1.7-3.6 3-8 3s-8-1.3-8-3v-3zM4 14.5c0 1.7 3.6 3 8 3s8-1.3 8-3v3c0 1.7-3.6 3-8 3s-8-1.3-8-3v-3z" />
  </svg>
);
const WalletBig = () => (
  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 7h18v12H3zM3 7l3-3h12l3 3M3 12h18" />
    <path d="M9 12v1.5a3 3 0 0 0 6 0V12" />
  </svg>
);

export default function LaporanKepsekPage() {
  const router = useRouter();
  const { session, logout } = useRoleGuard("kepsek");
  const profil = useKepsekProfil(!!session, logout);

  const [daftar, setDaftar] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [fMetode, setFMetode] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/kepsek/pembayaran", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login/kepsek");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memuat data.");
        return;
      }
      setDaftar(json.daftar);
      setError("");
    } catch {
      setError("Gagal memuat data. Pastikan project berjalan dan MySQL di Laragon sudah Start.");
    }
  }, [router]);

  useEffect(() => {
    if (!session) return;
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [session, load]);

  const hasil = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return (daftar ?? []).filter((x) => {
      if (kw && !(x.nama.toLowerCase().includes(kw) || (x.nisn ?? "").includes(kw) || noPendaftar(x).toLowerCase().includes(kw)))
        return false;
      if (fMetode && x.metode !== fMetode) return false;
      if (dari && x.tanggal_bayar < dari) return false;
      if (sampai && x.tanggal_bayar > sampai) return false;
      return true;
    });
  }, [daftar, q, fMetode, dari, sampai]);

  if (!session) return null;

  const semua = daftar ?? [];
  const berhasil = semua.filter((x) => x.status === "terverifikasi");
  const jml = (s: StatusBayar) => semua.filter((x) => x.status === s).length;
  const totalNominal = berhasil.reduce((a, x) => a + Number(x.nominal), 0);
  const pct = (f: (x: Row) => boolean) =>
    berhasil.length ? Math.round((berhasil.filter(f).length / berhasil.length) * 100) : 0;
  const visible = hasil.slice(0, limit);
  const selected = semua.find((x) => x.id === selectedId) ?? null;

  const CARDS = [
    { label: "Total Pembayaran", value: semua.length, bg: "#a3cc8c", icon: <UsersIcon size={52} />, ic: "#0d5a14" },
    { label: "Berhasil Bayar", value: berhasil.length, bg: "#8fb455", icon: <CheckCircleIcon size={50} />, ic: "#6cc04a" },
    { label: "Menunggu Verifikasi", value: jml("menunggu"), bg: "#47b2b0", icon: <ClockIcon size={50} />, ic: "#1f6f86" },
    { label: "Ditolak", value: jml("ditolak"), bg: "#b86a4b", icon: <XCircleIcon size={50} />, ic: "#d23a3a" },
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
            <input
              type="search"
              placeholder="Cari informasi..."
              aria-label="Cari informasi"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimit(PAGE);
              }}
            />
          </label>
          <div className="kp-profile">
            <span className="kp-avatar">
              <KepsekAvatar foto={profil?.foto} v={profil?.v} />
            </span>
            <div>
              <strong>{profil?.nama ?? NAMA_HEADER}</strong>
              <small>{profil?.jabatan ?? "Kepala Sekolah"}</small>
            </div>
          </div>
        </div>

        {error && <p className="kd-err">{error}</p>}

        <div className="kd-banner">
          <DatabaseIcon />
          <div>
            <h1>Laporan Pembayaran</h1>
            <p>Rekapitulasi pembayaran formulir pendaftaran SPMB</p>
          </div>
        </div>

        <div className="kp-cards kl-cards">
          {CARDS.map((c) => (
            <div key={c.label} className="kp-card" style={{ background: c.bg }}>
              <div className="kp-card-top">
                <span style={{ color: c.ic }}>{c.icon}</span>
                <div>
                  <p>{c.label}</p>
                  <b>{c.value}</b>
                </div>
              </div>
              <p className="kp-unit">Pembayaran</p>
            </div>
          ))}
        </div>

        <div className="kl-row">
          <div className="kl-nominal">
            <span style={{ color: "#2f8a14", fontSize: "2.6rem", lineHeight: 1 }} aria-hidden>$</span>
            <div>
              <small>Total Nominal</small>
              <b>{nomor(totalNominal)}</b>
              <small>Dari {berhasil.length} Pembayar</small>
            </div>
          </div>
          <div className="kl-metode">
            <WalletBig />
            <div>
              <h3>Metode Pembayaran</h3>
              <div className="kl-persen">
                <span>Transfer Bank: {pct((x) => x.tipe === "bank")}%</span>
                <span>E-Wallet: {pct((x) => x.tipe === "ewallet")}%</span>
                <span>Qris: {pct((x) => x.tipe === "qris")}%</span>
                <span>Lainnya: 0%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="kd-filters kl-filters">
          <label className="kd-box kd-cari">
            <SearchIcon size={26} />
            <input
              type="search"
              placeholder="Cari nama / NISN / No. Pendaftar..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setLimit(PAGE);
              }}
              aria-label="Cari nama, NISN, atau nomor pendaftar"
            />
          </label>
          <div className="kd-box kd-tgl">
            <span>Tanggal Bayar</span>
            <div>
              <input type="date" value={dari} max={sampai || undefined} onChange={(e) => { setDari(e.target.value); setLimit(PAGE); }} aria-label="Dari tanggal" />
              <em>-</em>
              <input type="date" value={sampai} min={dari || undefined} onChange={(e) => { setSampai(e.target.value); setLimit(PAGE); }} aria-label="Sampai tanggal" />
            </div>
          </div>
          <div className="kd-box kd-stat">
            <span>Metode</span>
            <select
              value={fMetode}
              onChange={(e) => {
                setFMetode(e.target.value);
                setLimit(PAGE);
              }}
              aria-label="Filter metode pembayaran"
            >
              <option value="">Semua Metode</option>
              {METODE.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="kd-wrap">
          <table className="kd-table">
            <thead>
              <tr>
                <th>NO</th>
                <th>Nomor Pendaftar</th>
                <th>Nama Calon Murid</th>
                <th>Metode</th>
                <th>Nominal</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {!daftar && !error && (
                <tr>
                  <td colSpan={7} className="empty">Memuat data...</td>
                </tr>
              )}
              {daftar && visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    {daftar.length === 0 ? "Belum ada pembayaran." : "Tidak ada data yang cocok."}
                  </td>
                </tr>
              )}
              {visible.map((x, i) => (
                <tr key={x.id}>
                  <td>{i + 1}.</td>
                  <td>{noPendaftar(x)}</td>
                  <td>{x.nama}</td>
                  <td>{namaMetode(x.metode)}</td>
                  <td>{rupiah(Number(x.nominal))}</td>
                  <td>
                    <span className={`kd-tag ${TAG[x.status].cls}`}>{TAG[x.status].text}</span>
                  </td>
                  <td>
                    <button type="button" className="kd-detail" onClick={() => setSelectedId(x.id)}>
                      Lihat Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="kd-more">
          {daftar && <small>Menampilkan {visible.length} dari {hasil.length} pembayaran</small>}
          {hasil.length > limit && (
            <button type="button" onClick={() => setLimit((l) => l + PAGE)}>
              Lainnya <span aria-hidden>›</span>
            </button>
          )}
        </div>
      </section>

      {selected && (
        <div className="modal-bg" onClick={() => setSelectedId(null)} role="presentation">
          <div className="modal kd-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h2>Detail Pembayaran</h2>
            <p className="kd-note">Hanya untuk dilihat. Pembayaran tidak dapat diubah atau dihapus oleh Kepala Sekolah.</p>
            <dl>
              <dt>No. Pendaftar</dt>
              <dd>{noPendaftar(selected)}</dd>
              <dt>Nama</dt>
              <dd>{selected.nama}</dd>
              <dt>NISN</dt>
              <dd>{selected.nisn ?? "-"}</dd>
              <dt>Jurusan</dt>
              <dd>{selected.jurusan ?? "-"}</dd>
              <dt>Metode</dt>
              <dd>
                {namaMetode(selected.metode)} ({NAMA_TIPE[selected.tipe] ?? selected.tipe})
              </dd>
              <dt>Nominal</dt>
              <dd>{rupiah(Number(selected.nominal))}</dd>
              <dt>Nama Pengirim</dt>
              <dd>{selected.nama_pengirim}</dd>
              <dt>{selected.tipe === "bank" ? "No. Rekening" : "No. E-Wallet"}</dt>
              <dd>{selected.no_pengirim || "-"}</dd>
              <dt>No. Referensi</dt>
              <dd>{selected.no_referensi || "-"}</dd>
              <dt>Tanggal Bayar</dt>
              <dd>{tglTampil(selected.tanggal_bayar)}</dd>
              <dt>Dikirim Pada</dt>
              <dd>{waktu(selected.dibuat_pada)}</dd>
              <dt>Status</dt>
              <dd>
                <span className={`kd-tag ${TAG[selected.status].cls}`}>{TAG[selected.status].text}</span>
              </dd>
            </dl>
            <button type="button" className="kd-close" onClick={() => setSelectedId(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
