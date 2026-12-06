"use client";

// Halaman publik "Hasil Seleksi" (tanpa login). Data langsung dari database.
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/status.css";
import "../styles/hasilseleksi.css";

const MENU = [
  { label: "HOME", href: "/", icon: "/icons/home.svg" },
  { label: "INFORMASI", href: "/informasi", icon: "/icons/info.svg" },
  { label: "STATISTIK", href: "/statistik", icon: "/icons/statistik.svg" },
  { label: "HASIL SELEKSI", href: "/hasil-seleksi", icon: "/icons/hasil.svg", active: true },
];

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
type Data = { ringkasan: { total: number }; daftar: Row[] };

type Putusan = "ok" | "proses" | "belum";
// Diterima = lolos | Belum Diterima = ditetapkan tidak lulus | selebihnya masih diproses
function putusan(r: Row): Putusan {
  if (r.status === "lolos") return "ok";
  if (r.hasil === "tidak_lulus") return "belum";
  return "proses";
}
const TAG: Record<Putusan, { text: string; cls: string }> = {
  ok: { text: "Diterima", cls: "diterima" },
  proses: { text: "Dalam Proses", cls: "proses" },
  belum: { text: "Belum Diterima", cls: "belum" },
};
const PESAN: Record<Putusan, string> = {
  ok: "Selamat, kamu diterima di sekolah tujuan.",
  proses: "Hasil seleksi masih dalam tahap pengolahan.",
  belum: "Kamu belum masuk daftar penerimaan pada tahap ini.",
};
const fmtNilai = (n: number | null) => (n === null ? "-" : String(n).replace(".", ","));
const PER_HALAMAN = 8;

const Centang = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
const Jam = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 6v6.5l4 2" />
  </svg>
);
const Silang = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export default function HasilSeleksiPage() {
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
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const semua = data?.daftar ?? [];
  const jumlah = (p: Putusan) => semua.filter((r) => putusan(r) === p).length;
  // Data hasil seleksi = peserta yang sudah punya nilai atau sudah ada keputusan
  const peserta = useMemo(() => semua.filter((r) => r.nilai !== null || putusan(r) !== "proses"), [semua]);
  const belumIkut = semua.length - peserta.length;

  const hasil = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return peserta.filter((r) => {
      if (kw && !(r.nama.toLowerCase().includes(kw) || r.nomor.toLowerCase().includes(kw))) return false;
      if (fStatus && putusan(r) !== fStatus) return false;
      return true;
    });
  }, [peserta, q, fStatus]);

  const totalHal = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halIni = Math.min(hal, totalHal);
  const baris = hasil.slice((halIni - 1) * PER_HALAMAN, halIni * PER_HALAMAN);

  const tahap = (x: Row) => {
    const p = putusan(x);
    return [
      { t: "Pendaftaran & data diri diterima", cls: "done" },
      { t: "Data & berkas diverifikasi panitia", cls: x.status !== "terdaftar" ? "done" : "now" },
      { t: "Mengikuti tes seleksi", cls: x.nilai !== null ? "done" : x.status !== "terdaftar" ? "now" : "" },
      { t: p === "ok" ? "Hasil seleksi: diterima" : p === "belum" ? "Hasil seleksi: belum diterima" : "Penetapan hasil oleh panitia", cls: p === "proses" ? (x.nilai !== null ? "now" : "") : "done" },
    ];
  };

  return (
    <main className="hp">
      <div className="hp-bg">
        <Image src="/images/bacgorund.png" alt="" fill priority unoptimized />
      </div>

      <nav className="navbar">
        {MENU.map((item) => (
          <Link key={item.label} href={item.href} className={`nav-item ${item.active ? "active" : ""}`}>
            <Image src={item.icon} alt="" width={26} height={26} unoptimized />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="hp-wrap">
        <header className="hp-head">
          <h1>Hasil Seleksi</h1>
          <p>Pantau hasil seleksi penerimaan murid baru</p>
        </header>

        <h2 className="hp-pill">Status Seleksi</h2>
        <div className="hp-cards">
          <article className="hp-kartu ok">
            <span className="hp-ikon"><Centang /></span>
            <div>
              <h3>Diterima</h3>
              <p>Selamat kamu di terima di sekolah tujuan.</p>
              <b>{data ? jumlah("ok") : "-"} <small>calon murid</small></b>
            </div>
          </article>
          <article className="hp-kartu proses">
            <span className="hp-ikon"><Jam /></span>
            <div>
              <h3>Dalam Proses</h3>
              <p>Hasil seleksi masih dalam tahap pengolahan.</p>
              <b>{data ? jumlah("proses") : "-"} <small>calon murid</small></b>
            </div>
          </article>
          <article className="hp-kartu belum">
            <span className="hp-ikon"><Silang /></span>
            <div>
              <h3>Belum Diterima</h3>
              <p>Kamu belum masuk daftar penerimaan pada tahap ini.</p>
              <b>{data ? jumlah("belum") : "-"} <small>calon murid</small></b>
            </div>
          </article>
        </div>

        <h2 className="hp-pill">Data Hasil Seleksi</h2>

        {error && <p className="st-err">{error}</p>}

        <section className="st-panel" aria-label="Data hasil seleksi">
          <div className="st-tools">
            <label className="st-field">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                type="search"
                placeholder="Cari nama atau nomor pendaftar kamu..."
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
                <option value="ok">Diterima</option>
                <option value="proses">Dalam Proses</option>
                <option value="belum">Belum Diterima</option>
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
                      {peserta.length === 0 ? "Belum ada hasil seleksi yang dipublikasikan." : "Tidak ada data yang cocok."}
                    </td>
                  </tr>
                )}
                {baris.map((x, i) => {
                  const t = TAG[putusan(x)];
                  return (
                    <tr key={x.id}>
                      <td>{(halIni - 1) * PER_HALAMAN + i + 1}.</td>
                      <td>{x.nomor}</td>
                      <td>{x.nama}</td>
                      <td>{fmtNilai(x.nilai)}</td>
                      <td>{x.peringkat ?? "-"}</td>
                      <td>
                        <span className={`st-tag ${t.cls}`}>{t.text}</span>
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
            <span>{data ? `Menampilkan ${baris.length} dari ${hasil.length} peserta` : ""}</span>
            {totalHal > 1 && (
              <div className="st-pager">
                <button type="button" disabled={halIni === 1} onClick={() => setHal(halIni - 1)} aria-label="Sebelumnya">‹</button>
                {Array.from({ length: totalHal }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" className={n === halIni ? "on" : ""} onClick={() => setHal(n)}>
                    {n}
                  </button>
                ))}
                <button type="button" disabled={halIni === totalHal} onClick={() => setHal(halIni + 1)} aria-label="Berikutnya">›</button>
              </div>
            )}
          </div>
        </section>

        <p className="hp-info">
          {data && belumIkut > 0 ? `${belumIkut} pendaftar belum mengikuti seleksi dan belum tampil di tabel. ` : ""}
          Peringkat dihitung dari nilai tertinggi. NIK, NISN, dan berkas pendaftar tidak ditampilkan.
        </p>
      </div>

      {sel && (
        <div className="st-modal-bg" role="presentation" onClick={() => setSel(null)}>
          <div className="st-modal" role="dialog" aria-modal="true" aria-label="Detail hasil seleksi" onClick={(e) => e.stopPropagation()}>
            <h2>Detail Hasil Seleksi</h2>
            <p className="sub">{sel.nomor}</p>
            <dl>
              <dt>Nama</dt>
              <dd>{sel.nama}</dd>
              <dt>Jurusan</dt>
              <dd>{sel.jurusan}</dd>
              <dt>Nilai Seleksi</dt>
              <dd>{fmtNilai(sel.nilai)}</dd>
              <dt>Peringkat</dt>
              <dd>{sel.peringkat ?? "-"}</dd>
              <dt>Status</dt>
              <dd>
                <span className={`st-tag ${TAG[putusan(sel)].cls}`}>{TAG[putusan(sel)].text}</span>
              </dd>
            </dl>
            <p style={{ marginBottom: "0.8rem" }}>{PESAN[putusan(sel)]}</p>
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
    </main>
  );
}
