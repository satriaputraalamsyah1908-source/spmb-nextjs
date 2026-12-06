"use client";

import { useEffect, useRef, useState } from "react";

export type KepsekProfil = { nama: string; jabatan: string; foto: boolean; v: number; logout_menit: number };
export const EVENT_PROFIL = "kepsek-profil-berubah";

// Mengambil nama/foto Kepala Sekolah untuk header, dan menjalankan LOGOUT OTOMATIS
// kalau tidak ada aktivitas selama waktu yang dipilih di menu Pengaturan.
export function useKepsekProfil(aktif: boolean, logout: () => void) {
  const [profil, setProfil] = useState<KepsekProfil | null>(null);
  const keluar = useRef(logout);
  keluar.current = logout;

  useEffect(() => {
    if (!aktif) return;
    let batal = false;
    const muat = () =>
      fetch("/api/kepsek/profil", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!batal && j) setProfil(j);
        })
        .catch(() => {});
    muat();
    window.addEventListener(EVENT_PROFIL, muat);
    return () => {
      batal = true;
      window.removeEventListener(EVENT_PROFIL, muat);
    };
  }, [aktif]);

  const menit = profil?.logout_menit;
  useEffect(() => {
    if (!menit) return;
    let t: ReturnType<typeof setTimeout>;
    const mulai = () => {
      clearTimeout(t);
      t = setTimeout(() => keluar.current(), menit * 60 * 1000);
    };
    const acara = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    acara.forEach((a) => window.addEventListener(a, mulai, { passive: true }));
    mulai();
    return () => {
      clearTimeout(t);
      acara.forEach((a) => window.removeEventListener(a, mulai));
    };
  }, [menit]);

  return profil;
}
