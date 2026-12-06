"use client";

// Halaman publik "Statistik" - grafik pendaftar per bulan, data asli dari database.
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import "../styles/statistik.css";

const MENU = [
  { label: "HOME", href: "/", icon: "/icons/home.svg" },
  { label: "INFORMASI", href: "/informasi", icon: "/icons/info.svg" },
  { label: "STATISTIK", href: "/statistik", icon: "/icons/statistik.svg", active: true },
  { label: "HASIL SELEKSI", href: "/hasil-seleksi", icon: "/icons/hasil.svg" },
];

type Data = {
  bulan: { label: string; tahun: number }[];
  pendaftar: number[];
  bayar: number[];
  ringkasan: { total: number; terdaftar: number; terverifikasi: number; lolos: number };
  jurusan: { nama: string; jumlah: number }[];
};

// Skala sumbu Y yang "bulat" (kelipatan 5/10/dst) dengan 6 garis
function skala(maks: number) {
  const langkah = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => s * 5 >= Math.max(maks, 5)) ?? 10000;
  return { langkah, atas: langkah * 5 };
}

function Grafik({ label, nilai }: { label: string[]; nilai: number[] }) {
  const W = 1000;
  const H = 540;
  const L = 70;
  const R = 30;
  const T = 30;
  const B = 90;
  const { langkah, atas } = skala(Math.max(...nilai, 0));
  const x = (i: number) => L + (nilai.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (nilai.length - 1));
  const y = (v: number) => T + (1 - v / atas) * (H - T - B);
  const garis = [0, 1, 2, 3, 4, 5].map((k) => k * langkah);

  return (
    <svg className="stat-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Grafik: ${label.map((l, i) => `${l} ${nilai[i]}`).join(", ")}`}>
      {garis.map((v) => (
        <g key={v}>
          <line className="grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
          <text className="sumbu" x={L - 14} y={y(v) + 6} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {nilai.map((v, i) => (
        <line key={`d${i}`} className="drop" x1={x(i)} x2={x(i)} y1={y(v)} y2={y(0)} />
      ))}
      <polyline className="garis" points={nilai.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
      {nilai.map((v, i) => (
        <g key={`p${i}`}>
          <circle className="titik" cx={x(i)} cy={y(v)} r="8">
            <title>{`${label[i]}: ${v}`}</title>
          </circle>
          <text className="nilai" x={x(i)} y={y(v) - 16} textAnchor="middle">
            {v}
          </text>
        </g>
      ))}
      {label.map((l, i) => (
        <text key={`l${i}`} className="bulan" x={x(i)} y={H - 38} textAnchor="middle">
          {l}
        </text>
      ))}
    </svg>
  );
}

export default function StatistikPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [seri, setSeri] = useState<"pendaftar" | "bayar">("pendaftar");

  useEffect(() => {
    let batal = false;
    const muat = async () => {
      try {
        const res = await fetch("/api/statistik", { cache: "no-store" });
        const json = await res.json();
        if (batal) return;
        if (!res.ok) setError(json.error ?? "Gagal memuat data.");
        else {
          setData(json);
          setError("");
        }
      } catch {
        if (!batal) setError("Gagal memuat data. Pastikan project berjalan dan MySQL di Laragon sudah Start.");
      }
    };
    muat();
    const t = setInterval(muat, 30000);
    return () => {
      batal = true;
      clearInterval(t);
    };
  }, []);

  // Tampilkan tahun di label kalau rentang 7 bulan melewati pergantian tahun
  const lintasTahun = data ? new Set(data.bulan.map((b) => b.tahun)).size > 1 : false;
  const label = data ? data.bulan.map((b) => (lintasTahun ? `${b.label.slice(0, 3)} ${String(b.tahun).slice(2)}` : b.label)) : [];
  const nilai = data ? data[seri] : [];
  const maksJur = Math.max(...(data?.jurusan.map((j) => j.jumlah) ?? [0]), 1);
  const r = data?.ringkasan;

  return (
    <main className="stat-halaman">
      <div className="stat-bg">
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

      <div className="stat-wrap">
        <div className="stat-pill-wrap">
          <h1 className="stat-pill">Statistik SPMB Citra Negara</h1>
        </div>

        {error && <p className="stat-err">{error}</p>}

        <section className="stat-panel" aria-label="Grafik statistik">
          <div className="stat-tabs">
            <button type="button" className={seri === "pendaftar" ? "on" : ""} onClick={() => setSeri("pendaftar")}>
              Jumlah Pendaftar
            </button>
            <button type="button" className={seri === "bayar" ? "on" : ""} onClick={() => setSeri("bayar")}>
              Pembayaran Berhasil
            </button>
          </div>
          {data ? <Grafik label={label} nilai={nilai} /> : <p className="stat-note" style={{ padding: "6rem 0" }}>Memuat grafik...</p>}
          <p className="stat-note">
            {seri === "pendaftar" ? "Jumlah calon murid yang mendaftar" : "Jumlah pembayaran formulir yang sudah terverifikasi"} dalam 7 bulan terakhir.
          </p>
        </section>

        <div className="stat-row">
          <div className="stat-kartu">
            <b>{r ? r.total : "-"}</b>
            <span>Total Pendaftar</span>
          </div>
          <div className="stat-kartu">
            <b>{r ? r.terverifikasi : "-"}</b>
            <span>Terverifikasi</span>
          </div>
          <div className="stat-kartu">
            <b>{r ? r.terdaftar : "-"}</b>
            <span>Belum Terverifikasi</span>
          </div>
          <div className="stat-kartu">
            <b>{r ? r.lolos : "-"}</b>
            <span>Lolos Seleksi</span>
          </div>
        </div>

        <section className="stat-jur" aria-label="Peminat per jurusan">
          <h2>Peminat per Jurusan</h2>
          <ul>
            {(data?.jurusan ?? []).map((j) => (
              <li key={j.nama}>
                <span>{j.nama}</span>
                <div className="batang">
                  <i style={{ width: `${(j.jumlah / maksJur) * 100}%` }} />
                </div>
                <b>{j.jumlah}</b>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
