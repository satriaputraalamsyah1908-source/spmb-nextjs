"use client";

// Tombol "Cetak Laporan PDF" di halaman Data Pendaftar & Laporan milik Kepala Sekolah.
// Tombol disisipkan ke banner halaman, jadi file page.tsx masing-masing tidak diubah.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { cetakLaporanDana, cetakLaporanSiswa, type BayarLap, type PendaftarLap } from "../../lib/laporanKepsek";
import type { Penandatangan } from "../../lib/suratHasil";

async function ambilPenandatangan(): Promise<Penandatangan> {
  const dasar: Penandatangan = { nama: "Kepala Sekolah", nip: "", jabatan: "Kepala Sekolah" };
  try {
    const r = await fetch("/api/kepsek/pengaturan", { cache: "no-store" });
    if (r.ok) {
      const j = await r.json();
      const p = j.profil ?? {};
      return { nama: p.nama || dasar.nama, nip: p.nip || "", jabatan: p.jabatan || dasar.jabatan };
    }
  } catch {
    /* pakai profil singkat */
  }
  try {
    const r = await fetch("/api/kepsek/profil", { cache: "no-store" });
    if (r.ok) {
      const p = await r.json();
      return { nama: p.nama || dasar.nama, nip: "", jabatan: p.jabatan || dasar.jabatan };
    }
  } catch {
    /* abaikan */
  }
  return dasar;
}

export default function KepsekLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "";
  const jenis = path.startsWith("/dashboard/kepsek/laporan") ? "dana" : path.startsWith("/dashboard/kepsek/pendaftar") ? "siswa" : null;
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState("");

  // Cari banner halaman (muncul setelah halaman selesai memuat sesi)
  useEffect(() => {
    setTarget(null);
    if (!jenis) return;
    const cari = () => {
      const el = document.querySelector<HTMLElement>(".kd-banner");
      if (el) setTarget(el);
      return !!el;
    };
    if (cari()) return;
    const t = setInterval(() => {
      if (cari()) clearInterval(t);
    }, 300);
    return () => clearInterval(t);
  }, [jenis, path]);

  async function cetak() {
    if (!jenis || sibuk) return;
    setSibuk(true);
    setPesan("");
    try {
      const ttd = await ambilPenandatangan();
      const res = await fetch(jenis === "dana" ? "/api/kepsek/pembayaran" : "/api/kepsek/pendaftar", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal memuat data.");
      const ok =
        jenis === "dana"
          ? cetakLaporanDana(json.daftar as BayarLap[], ttd)
          : cetakLaporanSiswa(json.daftar as PendaftarLap[], ttd);
      if (!ok) setPesan("Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.");
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Gagal membuat laporan.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <>
      {children}
      {jenis &&
        target &&
        createPortal(
          <div style={{ marginLeft: "auto", display: "grid", justifyItems: "end", gap: "0.4rem", flexShrink: 0 }}>
            <button
              type="button"
              onClick={cetak}
              disabled={sibuk}
              style={{
                background: "#2f6a35",
                color: "#fff",
                border: 0,
                borderRadius: 999,
                padding: "0.7rem 1.4rem",
                fontSize: "1rem",
                cursor: sibuk ? "wait" : "pointer",
                opacity: sibuk ? 0.7 : 1,
              }}
            >
              {sibuk ? "Menyiapkan..." : jenis === "dana" ? "Cetak Laporan Dana (PDF)" : "Cetak Laporan Siswa (PDF)"}
            </button>
            {pesan && <small style={{ color: "#a02a14", maxWidth: 260, textAlign: "right" }}>{pesan}</small>}
          </div>,
          target
        )}
    </>
  );
}
