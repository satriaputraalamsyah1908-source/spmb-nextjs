"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, BadgeCheck, BookOpenCheck, Check, CircleHelp, Clock3, FileText, Megaphone, UserRound } from "lucide-react";
import { UserIcon } from "../../../components/Icons";
import SiswaSidebar from "../../../components/SiswaSidebar";
import { useRoleGuard } from "../../../lib/useRoleGuard";
import "../../../styles/biodata.css";
import "../../../styles/siswa.css";

type Ujian =
  | { terkunci: true }
  | { terkunci: false; mulai: boolean; selesai: false; sisaMs?: number }
  | { terkunci: false; mulai: true; selesai: true; nilai: number; benar: number; total: number };
type Status = "terdaftar" | "terverifikasi" | "lolos";
type Biodata = { nama: string; jurusan: string; nisn: string; status: Status };

const LABEL: Record<Status, string> = {
  terdaftar: "Belum Diterima",
  terverifikasi: "Dalam Proses",
  lolos: "Diterima",
};

const TAHAP = [
  { judul: "Pendaftaran", deskripsi: "Data diri calon siswa", Icon: FileText },
  { judul: "Verifikasi Berkas", deskripsi: "Pemeriksaan berkas", Icon: BadgeCheck },
  { judul: "Tes Seleksi", deskripsi: "Pengerjaan tes seleksi", Icon: BookOpenCheck },
  { judul: "Pengumuman", deskripsi: "Keputusan hasil seleksi", Icon: Megaphone },
];

export default function HasilSeleksiPage() {
  const router = useRouter();
  const { session, logout } = useRoleGuard("siswa");
  const [ujian, setUjian] = useState<Ujian | null>(null);
  const [biodata, setBiodata] = useState<Biodata | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    let batal = false;
    (async () => {
      try {
        const [u, b] = await Promise.all([
          fetch("/api/ujian?info=1", { cache: "no-store" }),
          fetch("/api/biodata", { cache: "no-store" }),
        ]);
        if (u.status === 401 || b.status === 401) {
          router.replace("/login/siswa");
          return;
        }
        const ud = await u.json();
        const bd = await b.json();
        if (batal) return;
        if (!u.ok) setError(ud.error ?? "Gagal memuat hasil.");
        else setUjian(ud);
        if (b.ok && bd.biodata && ["terdaftar", "terverifikasi", "lolos"].includes(bd.biodata.status)) {
          setBiodata(bd.biodata as Biodata);
        }
      } catch {
        if (!batal) setError("Gagal memuat hasil. Pastikan MySQL di Laragon sudah Start.");
      }
    })();
    return () => {
      batal = true;
    };
  }, [session, router]);

  if (!session) return null;

  const selesai = ujian && !ujian.terkunci && ujian.selesai ? ujian : null;
  const status = biodata?.status ?? null;
  const tahapan = [
    Boolean(biodata),
    status === "terverifikasi" || status === "lolos",
    Boolean(selesai),
    status === "lolos",
  ];
  const tahapAktif = tahapan.findIndex((done) => !done);
  const statusUtama = status === "lolos"
    ? { judul: "Selamat, Anda dinyatakan lolos", pesan: "Anda telah memenuhi kriteria seleksi. Silakan ikuti informasi dan arahan daftar ulang dari panitia.", kelas: "lolos" }
    : status === "terverifikasi"
      ? { judul: "Berkas Anda telah terverifikasi", pesan: "Pantau halaman ini untuk memperoleh informasi mengenai tahapan berikutnya dan pengumuman hasil seleksi.", kelas: "proses" }
      : status === "terdaftar"
        ? { judul: "Pendaftaran sedang diproses", pesan: "Berkas pendaftaran Anda sedang menunggu pemeriksaan dari panitia.", kelas: "menunggu" }
        : selesai
          ? { judul: "Nilai tes telah tersedia", pesan: "Nilai tes Anda telah tercatat. Keputusan akhir akan diumumkan oleh panitia.", kelas: "proses" }
          : { judul: "Hasil seleksi belum tersedia", pesan: "Selesaikan tahapan pendaftaran dan tes untuk memantau perkembangan proses seleksi.", kelas: "menunggu" };

  return (
    <div className="bd hasil-page">
      <SiswaSidebar
        active="hasil"
        onLogout={logout}
      />
      <main className="bd-main hasil-main">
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
          <div>
            <h1>Hasil Seleksi</h1>
            <p>Pantau perkembangan seleksi dan status penerimaan Anda di halaman ini.</p>
          </div>
        </header>

        {error && <p className="bd-msg error">{error}</p>}

        <section className={`hasil-status ${statusUtama.kelas}`} aria-live="polite">
          <div className="hasil-status-icon">
            {status === "lolos" ? <Check size={36} strokeWidth={3} /> : status === "terverifikasi" ? <BadgeCheck size={34} /> : <Clock3 size={34} />}
          </div>
          <div className="hasil-status-copy">
            <span>Status seleksi</span>
            <h2>{statusUtama.judul}</h2>
            <p>{statusUtama.pesan}</p>
          </div>
          {status && <span className="hasil-status-tag">{LABEL[status]}</span>}
        </section>

        <section className="hasil-progress" aria-labelledby="hasil-progress-title">
          <div className="hasil-section-heading">
            <div className="hasil-heading-icon"><FileText size={23} /></div>
            <div>
              <h2 id="hasil-progress-title">Tahapan Seleksi</h2>
              <p>Perkembangan proses pendaftaran Anda</p>
            </div>
          </div>
          <ol className="hasil-steps">
            {TAHAP.map(({ judul, deskripsi, Icon }, index) => {
              const done = tahapan[index];
              const active = !done && index === tahapAktif;
              return (
                <li className={`hasil-step ${done ? "done" : ""} ${active ? "current" : ""}`} key={judul}>
                  <span className="hasil-step-icon">
                    {done ? <Check size={22} strokeWidth={3} /> : <Icon size={21} />}
                  </span>
                  <span className="hasil-step-title">{index + 1}. {judul}</span>
                  <span className="hasil-step-description">{deskripsi}</span>
                  <span className="hasil-step-state">{done ? "Selesai" : active ? "Berlangsung" : "Menunggu"}</span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="hasil-content-grid">
          <section className="hasil-detail">
            <div className="hasil-section-heading">
              <div className="hasil-heading-icon"><Award size={24} /></div>
              <div>
                <h2>Detail Hasil Seleksi</h2>
                <p>Informasi pendaftaran dan hasil tes Anda</p>
              </div>
            </div>
            <div className="hasil-detail-body">
              <div className="hasil-outcome">
                <div className={`hasil-outcome-icon ${status === "lolos" ? "pass" : ""}`}>
                  {status === "lolos" ? <Check size={30} strokeWidth={3} /> : <Clock3 size={27} />}
                </div>
                <div>
                  <span className="hasil-eyebrow">Status pendaftaran</span>
                  <strong>{status ? LABEL[status] : "Belum tersedia"}</strong>
                  {selesai && (
                    <span className="hasil-score">
                      Nilai tes <b>{String(selesai.nilai).replace(".", ",")}</b>
                      <small>{selesai.benar} dari {selesai.total} jawaban benar</small>
                    </span>
                  )}
                </div>
              </div>
              <dl className="hasil-data">
                <div><dt>Nama lengkap</dt><dd>{biodata?.nama ?? session.nama}</dd></div>
                <div><dt>NISN</dt><dd>{biodata?.nisn || "Belum diisi"}</dd></div>
                <div><dt>Program pilihan</dt><dd>{biodata?.jurusan || "Belum diisi"}</dd></div>
                <div><dt>Email akun</dt><dd>{session.email}</dd></div>
              </dl>
            </div>
          </section>

          <aside className="hasil-info">
            <div className="hasil-info-heading">
              <Megaphone size={27} />
              <h2>Informasi Penting</h2>
            </div>
            {ujian?.terkunci ? (
              <div className="hasil-info-item">
                <span className="hasil-info-icon"><CircleHelp size={22} /></span>
                <div>
                  <strong>Tes seleksi belum terbuka</strong>
                  <p>Isi formulir pendaftaran dan unggah bukti biaya tes untuk mengakses seleksi.</p>
                  <button type="button" className="hasil-action" onClick={() => router.push("/dashboard/siswa/biodata")}>
                    Ke formulir <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            ) : selesai ? (
              <div className="hasil-info-item">
                <span className="hasil-info-icon"><BookOpenCheck size={22} /></span>
                <div>
                  <strong>Tes seleksi selesai</strong>
                  <p>Nilai tes telah tersimpan. Pantau halaman ini untuk pengumuman hasil akhir.</p>
                </div>
              </div>
            ) : ujian ? (
              <div className="hasil-info-item">
                <span className="hasil-info-icon"><BookOpenCheck size={22} /></span>
                <div>
                  <strong>{ujian.mulai ? "Tes sedang berlangsung" : "Tes siap dikerjakan"}</strong>
                  <p>{ujian.mulai ? "Lanjutkan tes dan kirim jawaban sebelum waktu berakhir." : "Kerjakan tes seleksi untuk melanjutkan proses pendaftaran Anda."}</p>
                  <button type="button" className="hasil-action" onClick={() => router.push("/dashboard/siswa/seleksi")}>
                    {ujian.mulai ? "Lanjutkan tes" : "Mulai tes"} <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="hasil-info-item">
                <span className="hasil-info-icon"><UserRound size={22} /></span>
                <div>
                  <strong>Pastikan data selalu benar</strong>
                  <p>Periksa kembali biodata dan pantau informasi terbaru dari panitia.</p>
                </div>
              </div>
            )}
            <div className="hasil-info-foot">
              <Clock3 size={17} />
              <span>Informasi diperbarui mengikuti perkembangan proses seleksi.</span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
