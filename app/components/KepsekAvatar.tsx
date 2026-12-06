import { UserIcon } from "./Icons";

// Foto Kepala Sekolah (kalau sudah diunggah), kalau belum tampil ikon orang.
export default function KepsekAvatar({ foto, v, size = 36 }: { foto?: boolean; v?: number; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return foto ? <img src={`/api/kepsek/foto?v=${v ?? 0}`} alt="Foto Kepala Sekolah" /> : <UserIcon size={size} />;
}
