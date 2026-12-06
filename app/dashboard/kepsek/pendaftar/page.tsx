"use client";

// Kepala Sekolah - Data Pendaftar: HANYA MELIHAT (tidak ada ubah / hapus / verifikasi).
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpIcon,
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
import KepsekAvatar from "../../../components/KepsekAvatar";
import { useKepsekProfil } from "../../../lib/useKepsekProfil";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import "../../../styles/dashboard.css";
import "../../../styles/kepsek.css";

type Status = "terdaftar" | "terverifikasi" | "lolos";
type Row = {
  id: number;
  nama: string;
  email: string;
  nik: string;
  nisn: string;
  jurusan: string;
  status: Status;
  nilai: string | number | null;
  dibuat_pada: string;
};
type Periode = { now: number; prev: number };
type Ringkasan = {
  total: number;
  terdaftar: number;
  terverifikasi: number;
  lolos: number;
  ditolak: number;
  periode: { total: Periode; terverifikasi: Periode; proses: Periode; ditolak: Periode };
};

const NAMA_HEADER = "Drs.Yanto Santoso"; // sama dengan dashboard Kepala Sekolah
const TAG: Record<Status, { text: string; cls: string }> = {
  lolos: { text: "Diterima", cls: "diterima" },
  terverifikasi: { text: "Dalam Proses", cls: "proses" },
  terdaftar: { text: "Belum Diterima", cls: "belum" },
};
const PAGE = 5;
const REFRESH_MS = 15000;

const noPendaftar = (r: Row) =>
  `SPMB${new Date(r.dibuat_pada).getFullYear() % 100 || 26}${String(r.id).padStart(6, "0")}`;
const nilaiNum = (r: Row) => (r.nilai === null || r.nilai === "" ? null : Number(r.nilai));
const fmtNilai = (n: number | null) => (n === null ? "-" : String(n).replace(".", ","));
const tglKey = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const tglTampil = (iso: string) =>
  Number.isNaN(new Date(iso).getTime()) ? "-" : tglKey(iso).split("-").reverse().join("/");
function persen(p?: Periode) {
  if (!p) return 0;
  if (p.prev === 0) return p.now > 0 ? 100 : 0;
  return Math.round(((p.now - p.prev) / p.prev) * 100);
}

const MENU = [
  { label: "Dashboard", icon: <HomeIcon size={34} />, href: "/dashboard/kepsek" },
  { label: "Data Pendaftar", icon: <UsersIcon size={30} />, active: true },
  { label: "Laporan", icon: <TrendIcon size={30} />, href: "/dashboard/kepsek/laporan" },
  { label: "Pengaturan", icon: <GearIcon size={30} />, href: "/dashboard/kepsek/pengaturan" },
];

export default function DataPendaftarKepsekPage() {
  const router = useRouter();
  const { session, logout } = useRoleGuard("kepsek");
  const profil = useKepsekProfil(!!session, logout);

  const [daftar, setDaftar] = useState<Row[] | null>(null);
  const [ring, setRing] = useState<Ringkasan | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [fStatus, setFStatus] = useState<"" | Status>("");
  const [limit, setLimit] = useState(PAGE);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([
        fetch("/api/kepsek/pendaftar", { cache: "no-store" }),
        fetch("/api/kepsek/ringkasan", { cache: "no-store" }),
      ]);
      if (a.status === 401 || b.status === 401) {
        router.replace("/login/kepsek");
        return;
      }
      const ja = await a.json();
      const jb = await b.json();
      if (!a.ok) {
        setError(ja.error ?? "Gagal memuat data.");
        return;
      }
      setDaftar(ja.daftar);
      if (b.ok) setRing(jb);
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

  // Peringkat: nilai tertinggi = 1 (nilai sama -> peringkat sama)
  const peringkat = useMemo(() => {
    const m = new Map<number, number>();
    const nilai = (daftar ?? [])
      .map((r) => ({ id: r.id, n: nilaiNum(r) }))
      .filter((x): x is { id: number; n: number } => x.n !== null)
      .sort((a, b) => b.n - a.n);
    nilai.forEach((x, i) => {
      m.set(x.id, i > 0 && nilai[i - 1].n === x.n ? m.get(nilai[i - 1].id)! : i + 1);
    });
    return m;
  }, [daftar]);

  const hasil = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return (daftar ?? [])
      .filter((x) => {
        if (kw && !(x.nama.toLowerCase().includes(kw) || x.nisn.includes(kw) || noPendaftar(x).toLowerCase().includes(kw)))
          return false;
        if (fStatus && x.status !== fStatus) return false;
        const k = tglKey(x.dibuat_pada);
        if (dari && k < dari) return false;
        if (sampai && k > sampai) return false;
        return true;
      })
      .sort((a, b) => {
        const pa = peringkat.get(a.id) ?? Infinity;
        const pb = peringkat.get(b.id) ?? Infinity;
        return pa !== pb ? pa - pb : a.id - b.id;
      });
  }, [daftar, q, fStatus, dari, sampai, peringkat]);

  if (!session) return null;

  const visible = hasil.slice(0, limit);
  const selected = daftar?.find((x) => x.id === selectedId) ?? null;
  const r: Ringkasan = ring ?? {
    total: 0,
    terdaftar: 0,
    terverifikasi: 0,
    lolos: 0,
    ditolak: 0,
    periode: { total: { now: 0, prev: 0 }, terverifikasi: { now: 0, prev: 0 }, proses: { now: 0, prev: 0 }, ditolak: { now: 0, prev: 0 } },
  };
  const CARDS = [
    { label: "Total Pendaftar", value: r.total, p: persen(r.periode.total), bg: "#9fc5a6", icon: <UsersIcon size={52} />, ic: "#1e5a3a" },
    { label: "Sudah Terverifikasi", value: r.terverifikasi + r.lolos, p: persen(r.periode.terverifikasi), bg: "#8fb99d", icon: <CheckCircleIcon size={50} />, ic: "#1e5a3a" },
    { label: "Dalam Proses", value: r.terdaftar, p: persen(r.periode.proses), bg: "#a8cdaa", icon: <ClockIcon size={50} />, ic: "#1e5a3a" },
    { label: "Ditolak", value: r.ditolak, p: persen(r.periode.ditolak), bg: "#7aaf8a", icon: <XCircleIcon size={50} />, ic: "#1e5a3a" },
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
          <UsersIcon size={90} />
          <div>
            <h1>Data Pendaftar</h1>
            <p>Kelola dan pantau data siswa yang mendaftar di sistem SPMB.</p>
          </div>
        </div>

        <div className="kp-cards">
          {CARDS.map((c) => (
            <div key={c.label} className="kp-card" style={{ background: c.bg }}>
              <div className="kp-card-top">
                <span style={{ color: c.ic }}>{c.icon}</span>
                <div>
                  <p>{c.label}</p>
                  <b>{c.value}</b>
                </div>
              </div>
              <div className="kp-up">
                <span style={{ display: "inline-flex", transform: c.p < 0 ? "rotate(180deg)" : undefined }}>
                  <ArrowUpIcon size={26} />
                </span>
                <span>{Math.abs(c.p)}%</span>
              </div>
              <small>dari periode sebelum nya (7 hari)</small>
            </div>
          ))}
        </div>

        <div className="kd-filters">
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
            <span>Tanggal Daftar</span>
            <div>
              <input type="date" value={dari} max={sampai || undefined} onChange={(e) => { setDari(e.target.value); setLimit(PAGE); }} aria-label="Dari tanggal" />
              <em>-</em>
              <input type="date" value={sampai} min={dari || undefined} onChange={(e) => { setSampai(e.target.value); setLimit(PAGE); }} aria-label="Sampai tanggal" />
            </div>
          </div>
          <div className="kd-box kd-stat">
            <span>Status</span>
            <select
              value={fStatus}
              onChange={(e) => {
                setFStatus(e.target.value as "" | Status);
                setLimit(PAGE);
              }}
              aria-label="Filter status"
            >
              <option value="">Semua</option>
              <option value="lolos">Diterima</option>
              <option value="terverifikasi">Dalam Proses</option>
              <option value="terdaftar">Belum Diterima</option>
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
                <th>Nilai</th>
                <th>Peringkat</th>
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
                    {daftar.length === 0 ? "Belum ada pendaftar." : "Tidak ada data yang cocok."}
                  </td>
                </tr>
              )}
              {visible.map((x, i) => (
                <tr key={x.id}>
                  <td>{i + 1}.</td>
                  <td>{noPendaftar(x)}</td>
                  <td>{x.nama}</td>
                  <td>{fmtNilai(nilaiNum(x))}</td>
                  <td>{peringkat.get(x.id) ?? "-"}</td>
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
          {daftar && <small>Menampilkan {visible.length} dari {hasil.length} pendaftar</small>}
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
            <h2>Data Diri Pendaftar</h2>
            <p className="kd-note">Hanya untuk dilihat. Data tidak dapat diubah atau dihapus oleh Kepala Sekolah.</p>
            <dl>
              <dt>No. Pendaftar</dt>
              <dd>{noPendaftar(selected)}</dd>
              <dt>Nama</dt>
              <dd>{selected.nama}</dd>
              <dt>Email akun</dt>
              <dd>{selected.email}</dd>
              <dt>NIK</dt>
              <dd>{selected.nik}</dd>
              <dt>NISN</dt>
              <dd>{selected.nisn}</dd>
              <dt>Jurusan</dt>
              <dd>{selected.jurusan}</dd>
              <dt>Tanggal Daftar</dt>
              <dd>{tglTampil(selected.dibuat_pada)}</dd>
              <dt>Nilai</dt>
              <dd>{fmtNilai(nilaiNum(selected))}</dd>
              <dt>Peringkat</dt>
              <dd>{peringkat.get(selected.id) ?? "-"}</dd>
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
