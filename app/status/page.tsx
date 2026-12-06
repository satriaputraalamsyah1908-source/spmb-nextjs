"use client";

// Halaman publik "Status Pendaftaran" (tanpa login). Data langsung dari database.
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/status.css";

type Row = {
  id: number;
  nomor: string;
  nama: string;
  jurusan: string;
  status: "terdaftar" | "terverifikasi" | "lolos";
  hasil: "lulus" | "tidak_lulus" | null;
  nilai: number | null;
  peringkat: number | null;
  tanggal: string;
};
type Data = {
  ringkasan: { total: number; terdaftar: number; terverifikasi: number; lolos: number };
  daftar: Row[];
};

const PER_HALAMAN = 8;
const REFRESH_MS = 20000;

// Label status mengikuti desain: Diterima / Dalam Proses / Belum Diterima
function label(r: Row): { text: string; cls: string } {
  if (r.status === "lolos") return { text: "Diterima", cls: "diterima" };
  if (r.hasil === "tidak_lulus") return { text: "Tidak Diterima", cls: "belum" };
  if (r.status === "terverifikasi") return { text: "Dalam Proses", cls: "proses" };
  return { text: "Belum Diterima", cls: "belum" };
}
const fmtNilai = (n: number | null) => (n === null ? "-" : String(n).replace(".", ","));
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tgl = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  return y ? `${d} ${BULAN[m - 1]} ${y}` : ymd;
};

/* Ikon kartu (SVG sendiri) */
const IkonPendaftar = () => (
  <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden>
    <rect width="70" height="70" rx="6" fill="#f59a00" />
    <circle cx="35" cy="25" r="10" fill="#fff" />
    <path d="M14 58c0-12 9-18 21-18s21 6 21 18z" fill="#fff" />
  </svg>
);
const IkonVerif = () => (
  <svg width="74" height="74" viewBox="0 0 74 74" aria-hidden>
    <circle cx="37" cy="37" r="35" fill="#e9e9e9" stroke="#d0d0d0" />
    <rect x="18" y="16" width="38" height="42" rx="7" fill="#d4d4d4" />
    <path d="M24 28h26M24 38h26M24 48h18" stroke="#bdbdbd" strokeWidth="3" strokeLinecap="round" />
    <path d="m25 36 9 9 17-19" fill="none" stroke="#6fc22a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const IkonBelum = () => (
  <svg width="74" height="74" viewBox="0 0 74 74" fill="none" stroke="#2b7de1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M16 10h26l12 12v34H16z" />
    <path d="M42 10v12h12M24 24h12M24 31h12" />
    <circle cx="40" cy="42" r="11" fill="#eaf3ff" />
    <path d="m36 38 8 8M44 38l-8 8M48 50l12 12" />
  </svg>
);
const IkonLolos = () => (
  <svg width="74" height="74" viewBox="0 0 74 74" aria-hidden>
    <rect x="16" y="12" width="40" height="52" rx="5" fill="#f1c47a" stroke="#d99a3a" strokeWidth="2" />
    <rect x="22" y="20" width="28" height="38" rx="2" fill="#fff" />
    <rect x="30" y="7" width="12" height="9" rx="3" fill="#8b93a6" />
    <circle cx="36" cy="32" r="6" fill="#ffe08a" stroke="#d99a3a" />
    <path d="M26 50c0-7 5-10 10-10s10 3 10 10z" fill="#8ec5f0" />
    <circle cx="54" cy="52" r="12" fill="#6fcf97" stroke="#fff" strokeWidth="2" />
    <path d="m48 52 4 4 8-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function StatusPendaftaranPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [hal, setHal] = useState(1);
  const [sel, setSel] = useState<Row | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Gagal memuat data.");
        return;
      }
      setData(json);
      setError("");
    } catch {
      setError("Gagal memuat data. Pastikan project berjalan dan MySQL di Laragon sudah Start.");
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const hasil = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return (data?.daftar ?? []).filter((r) => {
      if (kw && !(r.nama.toLowerCase().includes(kw) || r.nomor.toLowerCase().includes(kw))) return false;
      if (fStatus && label(r).cls + ":" + label(r).text !== fStatus) return false;
      return true;
    });
  }, [data, q, fStatus]);

  const totalHal = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halamanIni = Math.min(hal, totalHal);
  const baris = hasil.slice((halamanIni - 1) * PER_HALAMAN, halamanIni * PER_HALAMAN);
  const r = data?.ringkasan ?? { total: 0, terdaftar: 0, terverifikasi: 0, lolos: 0 };

  const tahap = (x: Row) => {
    const sudah = [true, x.status !== "terdaftar", x.nilai !== null || x.status === "lolos", x.status === "lolos" || x.hasil === "tidak_lulus"];
    const idx = sudah.lastIndexOf(true);
    return [
      "Pendaftaran & data diri diterima",
      "Data & berkas diverifikasi panitia",
      "Mengikuti tes seleksi",
      x.hasil === "tidak_lulus" ? "Hasil seleksi: tidak diterima" : "Hasil seleksi: diterima",
    ].map((t, i) => ({ t, cls: sudah[i] ? (i === idx && i < 3 ? "now" : "done") : "" }));
  };

  return (
    <div className="st">
      <div className="st-bg">
        <Image src="/images/bacgorund.png" alt="" fill priority unoptimized />
      </div>

      <div className="st-wrap">
        <header className="st-bar">
          <Link href="/" className="st-brand">
            <Image src="/images/logo.png" alt="Logo SMK Citra Negara" width={40} height={40} unoptimized />
            <span>
              <strong>SPMB</strong>
              <small>SMK Citra Negara</small>
            </span>
          </Link>
          <nav className="st-links">
            <Link href="/">Beranda</Link>
            <Link href="/portal" className="utama">
              Daftar SPMB
            </Link>
          </nav>
        </header>

        <div className="st-head">
          <h1>Status Pendaftaran</h1>
          <p>Pantau perkembangan pendaftaran dan hasil seleksi penerimaan murid baru.</p>
        </div>

        <div className="st-cards">
          <div className="st-card c1">
            <div className="ico"><IkonPendaftar /></div>
            <b>{r.total}</b>
            <span>Pendaftar</span>
          </div>
          <div className="st-card c2">
            <div className="ico"><IkonVerif /></div>
            <b>{r.terverifikasi}</b>
            <span>Terverifikasi</span>
          </div>
          <div className="st-card c3">
            <div className="ico"><IkonBelum /></div>
            <b>{r.terdaftar}</b>
            <span>Belum Terverifikasi</span>
          </div>
          <div className="st-card c4">
            <div className="ico"><IkonLolos /></div>
            <b>{r.lolos}</b>
            <span>Lolos Seleksi</span>
          </div>
        </div>

        {error && <p className="st-err">{error}</p>}

        <section className="st-panel" aria-label="Daftar pendaftar">
          <div className="st-tools">
            <label className="st-field">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                type="search"
                placeholder="Cari nama atau nomor pendaftar..."
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setHal(1);
                }}
                aria-label="Cari nama atau nomor pendaftar"
              />
            </label>
            <label className="st-field">
              <select
                value={fStatus}
                onChange={(e) => {
                  setFStatus(e.target.value);
                  setHal(1);
                }}
                aria-label="Filter status"
              >
                <option value="">Semua Status</option>
                <option value="diterima:Diterima">Diterima</option>
                <option value="proses:Dalam Proses">Dalam Proses</option>
                <option value="belum:Belum Diterima">Belum Diterima</option>
                <option value="belum:Tidak Diterima">Tidak Diterima</option>
              </select>
            </label>
            <button type="button" className="st-segar" onClick={load}>
              Segarkan
            </button>
          </div>

          <div className="st-scroll">
            <table className="st-table">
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
                {!data && !error && (
                  <tr>
                    <td colSpan={7} className="kosong">Memuat data...</td>
                  </tr>
                )}
                {data && baris.length === 0 && (
                  <tr>
                    <td colSpan={7} className="kosong">
                      {data.daftar.length === 0 ? "Belum ada pendaftar." : "Tidak ada data yang cocok."}
                    </td>
                  </tr>
                )}
                {baris.map((x, i) => {
                  const l = label(x);
                  return (
                    <tr key={x.id}>
                      <td>{(halamanIni - 1) * PER_HALAMAN + i + 1}.</td>
                      <td>{x.nomor}</td>
                      <td>{x.nama}</td>
                      <td>{fmtNilai(x.nilai)}</td>
                      <td>{x.peringkat ?? "-"}</td>
                      <td>
                        <span className={`st-tag ${l.cls}`}>{l.text}</span>
                      </td>
                      <td>
                        <button type="button" className="st-detail" onClick={() => setSel(x)}>
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="st-foot">
            <span>
              {data ? `Menampilkan ${baris.length} dari ${hasil.length} pendaftar` : ""}
            </span>
            {totalHal > 1 && (
              <div className="st-pager">
                <button type="button" disabled={halamanIni === 1} onClick={() => setHal(halamanIni - 1)} aria-label="Sebelumnya">
                  ‹
                </button>
                {Array.from({ length: totalHal }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" className={n === halamanIni ? "on" : ""} onClick={() => setHal(n)}>
                    {n}
                  </button>
                ))}
                <button type="button" disabled={halamanIni === totalHal} onClick={() => setHal(halamanIni + 1)} aria-label="Berikutnya">
                  ›
                </button>
              </div>
            )}
          </div>
        </section>

        <p className="st-note">
          Data diperbarui otomatis. NIK, NISN, dan berkas pendaftar tidak ditampilkan di halaman ini.
        </p>
      </div>

      {sel && (
        <div className="st-modal-bg" role="presentation" onClick={() => setSel(null)}>
          <div className="st-modal" role="dialog" aria-modal="true" aria-label="Detail pendaftar" onClick={(e) => e.stopPropagation()}>
            <h2>Detail Pendaftar</h2>
            <p className="sub">{sel.nomor}</p>
            <dl>
              <dt>Nama</dt>
              <dd>{sel.nama}</dd>
              <dt>Jurusan</dt>
              <dd>{sel.jurusan}</dd>
              <dt>Tanggal Daftar</dt>
              <dd>{tgl(sel.tanggal)}</dd>
              <dt>Nilai Seleksi</dt>
              <dd>{fmtNilai(sel.nilai)}</dd>
              <dt>Peringkat</dt>
              <dd>{sel.peringkat ?? "-"}</dd>
              <dt>Status</dt>
              <dd>
                <span className={`st-tag ${label(sel).cls}`}>{label(sel).text}</span>
              </dd>
            </dl>
            <ul className="st-steps">
              {tahap(sel).map((s) => (
                <li key={s.t} className={s.cls}>
                  <i>{s.cls === "done" ? "✓" : ""}</i>
                  {s.t}
                </li>
              ))}
            </ul>
            <button type="button" className="tutup" onClick={() => setSel(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
