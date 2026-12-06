// Aturan pengaturan Kepala Sekolah (dipakai di browser DAN server).
import { cekNama, EMAIL_RE } from "./validasi";

export const LOGOUT_PILIHAN = [15, 30, 60, 120]; // menit
export const FOTO_MAX = 2 * 1024 * 1024; // 2 MB
export const FOTO_EXT = ["jpg", "jpeg", "png", "webp"];
export const VERSI_APP = "v1.0.0";

export type ProfilInput = { nama: string; nip: string; jabatan: string; email: string };

export function cekProfil(v: ProfilInput): string | null {
  const n = cekNama(v.nama);
  if (n) return n;
  if (v.nama.trim().length > 100) return "Nama maksimal 100 karakter.";
  if (!/^[0-9 ]{0,30}$/.test(v.nip.trim())) return "NIP hanya boleh berisi angka (maks. 30 digit).";
  const j = v.jabatan.trim();
  if (j.length < 3) return "Jabatan minimal 3 karakter.";
  if (j.length > 60) return "Jabatan maksimal 60 karakter.";
  if (!v.email.trim()) return "Email wajib diisi.";
  if (!EMAIL_RE.test(v.email.trim())) return "Format email tidak valid.";
  return null;
}

export function cekFoto(nama: string, ukuran: number): string | null {
  const ext = nama.split(".").pop()?.toLowerCase() ?? "";
  if (!FOTO_EXT.includes(ext)) return "Foto harus berformat JPG, PNG, atau WEBP.";
  if (ukuran > FOTO_MAX) return `Ukuran foto maksimal ${FOTO_MAX / 1024 / 1024}mb.`;
  return null;
}

export function cekPasswordBaru(lama: string, baru: string, ulangi: string): string | null {
  if (!lama) return "Password lama wajib diisi.";
  if (baru.length < 8) return "Password baru minimal 8 karakter.";
  if (baru.length > 72) return "Password baru maksimal 72 karakter.";
  if (!/[A-Za-z]/.test(baru) || !/\d/.test(baru)) return "Password baru harus berisi huruf dan angka.";
  if (baru === lama) return "Password baru tidak boleh sama dengan password lama.";
  if (baru !== ulangi) return "Konfirmasi password tidak sama.";
  return null;
}

export type SistemInput = { mulai: string; selesai: string; maks: string };
const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function cekSistem(v: SistemInput): string | null {
  const ada = v.mulai || v.selesai;
  if (ada) {
    if (!YMD.test(v.mulai) || !YMD.test(v.selesai)) return "Isi tanggal mulai dan tanggal selesai periode pendaftaran.";
    if (v.selesai < v.mulai) return "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  }
  if (v.maks.trim() !== "") {
    if (!/^\d+$/.test(v.maks.trim())) return "Jumlah peserta maksimal harus berupa angka bulat.";
    const n = Number(v.maks);
    if (n < 1 || n > 100000) return "Jumlah peserta maksimal harus antara 1 dan 100.000.";
  }
  return null;
}
