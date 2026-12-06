// Aturan validasi yang dipakai di browser DAN di server (satu sumber, supaya sama).

export const JURUSAN = [
  "Pengembangan Perangkat Lunak dan Gim",
  "Desain Komunikasi dan Visual",
  "Manajemen Perkantoran dan Layanan Bisnis",
  "Teknik Komputer dan Jaringan Telekomunikasi",
  "Perhotelan",
] as const;

export const IJAZAH_MAX = 5 * 1024 * 1024; // 5 MB
export const IJAZAH_EXT = ["pdf", "jpg", "jpeg", "png"];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function cekNama(v: string): string | null {
  const n = v.trim();
  if (!n) return "Nama lengkap wajib diisi.";
  if (n.length < 3) return "Nama minimal 3 karakter.";
  if (!/^[\p{L}\s.'-]+$/u.test(n)) return "Nama hanya boleh berisi huruf.";
  return null;
}

export function cekEmail(v: string): string | null {
  if (!v.trim()) return "Email wajib diisi.";
  if (!EMAIL_RE.test(v.trim())) return "Format email tidak valid.";
  return null;
}

export function cekPassword(v: string): string | null {
  if (!v) return "Password wajib diisi.";
  if (v.length < 8) return "Password minimal 8 karakter.";
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Password harus mengandung huruf dan angka.";
  return null;
}

export function cekJurusan(v: string): string | null {
  if (!v) return "Jurusan wajib dipilih.";
  if (!(JURUSAN as readonly string[]).includes(v)) return "Jurusan tidak valid.";
  return null;
}

export function cekNik(v: string): string | null {
  if (!v) return "NIK wajib diisi.";
  if (!/^\d{16}$/.test(v)) return "NIK harus 16 digit angka.";
  return null;
}

export function cekNisn(v: string): string | null {
  if (!v) return "NISN wajib diisi.";
  if (!/^\d{10}$/.test(v)) return "NISN harus 10 digit angka.";
  return null;
}

export function cekIjazah(name: string, size: number): string | null {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (!IJAZAH_EXT.includes(ext)) return "File ijazah harus PDF, JPG, atau PNG.";
  if (size > IJAZAH_MAX) return "Ukuran file ijazah maksimal 5 MB.";
  return null;
}

/* ---------- Formulir pendaftaran (data lengkap) ---------- */
export const AGAMA = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] as const;
export const JENIS_KELAMIN = [
  { v: "L", t: "Laki-laki" },
  { v: "P", t: "Perempuan" },
] as const;

export type Formulir = {
  jenis_kelamin: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: string;
  no_hp: string;
  alamat: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  kode_pos: string;
  asal_sekolah: string;
  tahun_lulus: string;
  nama_ayah: string;
  pekerjaan_ayah: string;
  nama_ibu: string;
  pekerjaan_ibu: string;
  no_hp_ortu: string;
};
export const FORMULIR_KOSONG: Formulir = {
  jenis_kelamin: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  agama: "",
  no_hp: "",
  alamat: "",
  kelurahan: "",
  kecamatan: "",
  kota: "",
  provinsi: "",
  kode_pos: "",
  asal_sekolah: "",
  tahun_lulus: "",
  nama_ayah: "",
  pekerjaan_ayah: "",
  nama_ibu: "",
  pekerjaan_ibu: "",
  no_hp_ortu: "",
};

const teks = (v: string, label: string, min = 2, max = 100): string | null => {
  const s = v.trim();
  if (!s) return `${label} wajib diisi.`;
  if (s.length < min) return `${label} minimal ${min} karakter.`;
  if (s.length > max) return `${label} maksimal ${max} karakter.`;
  return null;
};
const nama = (v: string, label: string) => teks(v, label, 3, 100) || (/^[\p{L}\s.'-]+$/u.test(v.trim()) ? null : `${label} hanya boleh berisi huruf.`);
const hp = (v: string, label: string) => (!v.trim() ? `${label} wajib diisi.` : /^08\d{8,12}$/.test(v.trim()) ? null : `${label} harus diawali 08 dan 10-14 digit.`);

export function cekFormulir(f: Formulir): Partial<Record<keyof Formulir, string>> {
  const e: Partial<Record<keyof Formulir, string>> = {};
  const put = (k: keyof Formulir, m: string | null) => {
    if (m) e[k] = m;
  };
  put("jenis_kelamin", f.jenis_kelamin === "L" || f.jenis_kelamin === "P" ? null : "Jenis kelamin wajib dipilih.");
  put("tempat_lahir", teks(f.tempat_lahir, "Tempat lahir", 2, 60));

  if (!f.tanggal_lahir) e.tanggal_lahir = "Tanggal lahir wajib diisi.";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(f.tanggal_lahir) || Number.isNaN(new Date(f.tanggal_lahir).getTime())) e.tanggal_lahir = "Tanggal lahir tidak valid.";
  else {
    const lahir = new Date(f.tanggal_lahir);
    const umur = (Date.now() - lahir.getTime()) / (365.25 * 24 * 3600 * 1000);
    if (umur < 11 || umur > 25) e.tanggal_lahir = "Tanggal lahir tidak wajar (umur harus 11-25 tahun).";
  }

  put("agama", (AGAMA as readonly string[]).includes(f.agama) ? null : "Agama wajib dipilih.");
  put("no_hp", hp(f.no_hp, "Nomor HP"));
  put("alamat", teks(f.alamat, "Alamat", 5, 255));
  if (f.kelurahan.trim().length > 80) e.kelurahan = "Maksimal 80 karakter.";
  put("kecamatan", teks(f.kecamatan, "Kecamatan", 3, 80));
  put("kota", teks(f.kota, "Kota/Kabupaten", 3, 80));
  put("provinsi", teks(f.provinsi, "Provinsi", 3, 80));
  if (f.kode_pos.trim() && !/^\d{5}$/.test(f.kode_pos.trim())) e.kode_pos = "Kode pos harus 5 digit angka.";
  put("asal_sekolah", teks(f.asal_sekolah, "Asal sekolah", 3, 100));

  const th = Number(f.tahun_lulus);
  const tahunIni = new Date().getFullYear();
  put("tahun_lulus", /^\d{4}$/.test(f.tahun_lulus) && th >= tahunIni - 10 && th <= tahunIni + 1 ? null : `Tahun lulus harus antara ${tahunIni - 10} dan ${tahunIni + 1}.`);

  put("nama_ayah", nama(f.nama_ayah, "Nama ayah"));
  put("pekerjaan_ayah", teks(f.pekerjaan_ayah, "Pekerjaan ayah", 3, 60));
  put("nama_ibu", nama(f.nama_ibu, "Nama ibu"));
  put("pekerjaan_ibu", teks(f.pekerjaan_ibu, "Pekerjaan ibu", 3, 60));
  put("no_hp_ortu", hp(f.no_hp_ortu, "Nomor HP orang tua/wali"));
  return e;
}
