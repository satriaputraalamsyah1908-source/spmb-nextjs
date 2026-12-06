"use client";

// Halaman publik "Informasi" penerimaan murid baru.
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import JurusanLogo from "../components/JurusanLogo";
import { BIAYA_MAX, BIAYA_MIN, BIAYA_TES, JURUSAN_INFO } from "../lib/jurusan";
import { rupiah } from "../lib/pembayaran";
import "../styles/informasi.css";

const MENU = [
  { label: "HOME", href: "/", icon: "/icons/home.svg" },
  { label: "INFORMASI", href: "/informasi", icon: "/icons/info.svg", active: true },
  { label: "STATISTIK", href: "/statistik", icon: "/icons/statistik.svg" },
  { label: "HASIL SELEKSI", href: "/hasil-seleksi", icon: "/icons/hasil.svg" },
];

const ALUR = [
  ["Buat akun", "Pilih Daftar SPMB di beranda, pilih peran Calon Siswa, lalu buat akun baru."],
  ["Isi Data Diri", "Lengkapi nama, jurusan pilihan, NIK, NISN, dan unggah ijazah/SKL."],
  ["Bayar formulir", `Bayar biaya tes seleksi ${rupiah(BIAYA_TES)} di formulir pendaftaran, lalu langsung ikut tes. Siswa yang lulus membayar biaya jurusan (${rupiah(BIAYA_MIN)} - ${rupiah(BIAYA_MAX)}) lewat bank, e-wallet, atau QRIS.`],
  ["Verifikasi panitia", "Panitia memeriksa data, berkas, dan pembayaran kamu."],
  ["Ikut tes seleksi", "Setelah pembayaran terverifikasi, tes seleksi terbuka di menu Seleksi."],
  ["Lihat hasil", "Pantau hasil di menu Hasil Seleksi atau halaman Status Pendaftaran."],
];
const SYARAT = [
  "Lulusan SMP/MTs atau sederajat",
  "Ijazah atau Surat Keterangan Lulus (PDF/JPG/PNG)",
  "NIK (16 digit) dan NISN (10 digit) yang benar",
  "Memilih salah satu jurusan yang tersedia",
  "Membayar biaya tes seleksi saat mengisi formulir, dan biaya jurusan setelah dinyatakan lulus",
];

export default function InformasiPage() {
  const [jumlah, setJumlah] = useState<Record<string, number>>({});
  const [total, setTotal] = useState<number | null>(null);

  // Jumlah peminat tiap jurusan (data asli; tanpa data pribadi)
  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return;
        const m: Record<string, number> = {};
        for (const r of j.daftar as { jurusan: string }[]) m[r.jurusan] = (m[r.jurusan] ?? 0) + 1;
        setJumlah(m);
        setTotal(j.ringkasan.total);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="inf">
      <section className="inf-hero">
        <Image src="/images/bacgorund.png" alt="Foto sekolah" fill priority unoptimized className="hero-bg" />
        <div className="hero-overlay" />

        <nav className="navbar">
          {MENU.map((item) => (
            <Link key={item.label} href={item.href} className={`nav-item ${item.active ? "active" : ""}`}>
              <Image src={item.icon} alt="" width={26} height={26} unoptimized />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="inf-intro">
          <h1 className="inf-pill">Informasi Penerimaan Siswa Baru</h1>
          <div className="inf-text">
            <p>
              Selamat datang di halaman Sistem Penerimaan Murid Baru (SPMB). Halaman ini disediakan sebagai pusat informasi bagi calon murid dan orang tua/wali yang ingin mengetahui lebih lanjut mengenai proses penerimaan murid baru di sekolah. Seluruh informasi mengenai persyaratan, jadwal pendaftaran, tahapan seleksi, hingga pengumuman hasil penerimaan dapat dilihat melalui sistem ini.
            </p>
            <p>
              Sebelum melakukan pendaftaran, calon murid diharapkan membaca dan memahami seluruh informasi serta persyaratan yang telah ditentukan. Pastikan data yang diisi pada formulir pendaftaran sudah benar dan sesuai dengan dokumen yang dimiliki. Kelengkapan dan ketepatan data sangat penting agar proses pendaftaran dapat berjalan dengan lancar dan tidak menimbulkan kendala pada tahap berikutnya.
            </p>
            <p>
              Pendaftaran dilakukan sesuai dengan jadwal yang telah ditentukan oleh pihak sekolah. Setelah proses pendaftaran selesai, calon murid dapat mengikuti setiap tahapan penerimaan sesuai ketentuan yang berlaku. Informasi mengenai status pendaftaran, proses seleksi, dan hasil penerimaan akan disampaikan melalui sistem secara berkala.
            </p>
            <p>
              Kami mengimbau kepada seluruh calon murid dan orang tua/wali untuk selalu memperhatikan informasi terbaru yang tersedia di halaman SPMB. Apabila terdapat perubahan jadwal atau ketentuan, informasi akan diperbarui melalui sistem. Mari ikuti proses penerimaan murid baru dengan tertib, teliti, dan penuh semangat untuk memulai perjalanan pendidikan di sekolah kami.
            </p>
          </div>
        </div>

        <div className="inf-fakta">
          <div>
            <b>{JURUSAN_INFO.length}</b>
            <span>Program keahlian</span>
          </div>
          <div>
            <b>{rupiah(BIAYA_MIN)} - {rupiah(BIAYA_MAX)}</b>
            <span>Biaya jurusan (tes seleksi {rupiah(BIAYA_TES)})</span>
          </div>
          <div>
            <b>{total === null ? "-" : total}</b>
            <span>Calon murid sudah mendaftar</span>
          </div>
        </div>
      </section>

      <section className="inf-sec" aria-label="Informasi Jurusan">
        <div className="inf-sec-head">
          <svg width="80" height="80" viewBox="0 0 80 80" fill="currentColor" aria-hidden>
            <path d="M18 14h44v10H18zM30 6h20l4 8H26z" opacity="0.9" />
            <circle cx="40" cy="38" r="12" />
            <path d="M12 76c0-16 12-24 28-24s28 8 28 24z" />
          </svg>
          <div>
            <h2>Informasi Jurusan</h2>
            <p>Informasi Jurusan SMK Citra Negara</p>
          </div>
        </div>

        <div className="inf-grid">
          {JURUSAN_INFO.map((j) => (
            <article key={j.kode} className="inf-jur" style={{ background: j.warnaKartu }}>
              <div className="inf-jur-top">
                {j.logo && <JurusanLogo kode={j.kode} />}
                <h3>
                  {j.namaKartu}
                  <small>({j.kode})</small>
                </h3>
              </div>
              <p className="inf-biaya">
                Biaya jurusan <b>{rupiah(j.biaya)}</b>
                <small>Dibayar setelah lulus seleksi</small>
              </p>
              <div className="inf-jur-bot">
                <em>
                  {j.formulir ? `${jumlah[j.formulir] ?? 0} pendaftar` : "Segera dibuka"}
                </em>
                <Link href={`/informasi/${j.slug}`} className="inf-more">
                  Selengkapnya
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="inf-sec" aria-label="Alur dan persyaratan">
        <div className="inf-dua">
          <div className="inf-box">
            <h3>Alur Pendaftaran</h3>
            <ol className="inf-alur">
              {ALUR.map(([judul, isi]) => (
                <li key={judul}>
                  <div>
                    <b>{judul}</b>
                    <span>{isi}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="inf-box">
            <h3>Persyaratan</h3>
            <ul className="inf-syarat">
              {SYARAT.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <div className="inf-cta">
              <Link href="/portal">Daftar SPMB</Link>
              <Link href="/status" className="alt">
                Cek Status Pendaftaran
              </Link>
            </div>
          </div>
        </div>
      </section>

      <p className="inf-foot">© SMK Citra Negara - Sistem Penerimaan Murid Baru</p>

    </main>
  );
}
