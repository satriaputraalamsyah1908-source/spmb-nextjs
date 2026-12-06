// Halaman detail satu jurusan (dibuka dari tombol "Selengkapnya").
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import JurusanLogo from "../../components/JurusanLogo";
import { BIAYA_TES, cariJurusan, JURUSAN_INFO, type Daftar } from "../../lib/jurusan";
import { rupiah } from "../../lib/pembayaran";
import "../../styles/informasi.css";

const MENU = [
  { label: "HOME", href: "/", icon: "/icons/home.svg" },
  { label: "INFORMASI", href: "/informasi", icon: "/icons/info.svg", active: true },
  { label: "STATISTIK", href: "/statistik", icon: "/icons/statistik.svg" },
  { label: "HASIL SELEKSI", href: "/hasil-seleksi", icon: "/icons/hasil.svg" },
];

export function generateStaticParams() {
  return JURUSAN_INFO.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const j = cariJurusan((await params).slug);
  return { title: j ? `${j.judul} - SPMB` : "Jurusan - SPMB" };
}

function Isi({ d }: { d: Daftar }) {
  const Tag = d.urut ? "ol" : "ul";
  return (
    <>
      {d.intro && <p>{d.intro}</p>}
      <Tag className={d.urut ? "jd-ol" : "jd-ul"}>
        {d.butir.map((b) => (
          <li key={b.t}>
            {b.t}
            {b.sub && (
              <ul>
                {b.sub.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </Tag>
      {d.penutup && <p>{d.penutup}</p>}
    </>
  );
}

export default async function DetailJurusanPage({ params }: { params: Promise<{ slug: string }> }) {
  const j = cariJurusan((await params).slug);
  if (!j) return notFound();

  return (
    <main className="jd" style={{ background: j.warnaDetail }}>
      <nav className="navbar jd-nav">
        {MENU.map((item) => (
          <Link key={item.label} href={item.href} className={`nav-item ${item.active ? "active" : ""}`}>
            <Image src={item.icon} alt="" width={26} height={26} unoptimized />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="jd-wrap">
        <Link href="/informasi" className="jd-back">
          ‹ Kembali ke Informasi
        </Link>

        <header className="jd-head">
          {j.logo && <JurusanLogo kode={j.kode} className="jd-logo" />}
          <h1>{j.judul}</h1>
        </header>

        <p className="jd-biaya">
          Biaya jurusan ini: <b>{rupiah(j.biaya)}</b>
          <small>Dibayar setelah lulus seleksi. Biaya tes seleksi {rupiah(BIAYA_TES)} dibayar di formulir pendaftaran.</small>
        </p>

        <div className="jd-intro">
          {j.pengantar.map((p) => (
            <p key={p.slice(0, 30)}>{p}</p>
          ))}
        </div>

        <section>
          <h2>Hal yang akan di pelajari:</h2>
          <Isi d={j.belajar} />
        </section>

        <section>
          <h2>Prospek Karir:</h2>
          <Isi d={j.prospek} />
        </section>

        <div className="jd-cta">
          <Link href="/portal">Daftar SPMB</Link>
          <Link href="/informasi" className="alt">
            Lihat jurusan lain
          </Link>
        </div>
      </div>
    </main>
  );
}
