"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { ClipboardChart, ClipboardList, HomeFill, WalletIcon } from "./FormIcons";
import { LogoutIcon, UserIcon } from "./Icons";

export type SiswaMenu = "dashboard" | "biodata" | "seleksi" | "hasil" | "pembayaran";

type Props = {
  active: SiswaMenu;
  onLogout: () => void;
  /** (tidak dipakai lagi) status menu sekarang selalu diambil dari server lewat /api/siswa/akses */
  lunas?: boolean | null;
};

export default function SiswaSidebar({ active, onLogout }: Props) {
  const router = useRouter();
  // Seleksi terbuka setelah formulir (+ bukti biaya tes) dikirim; Pembayaran terbuka setelah dinyatakan lulus.
  const [akses, setAkses] = useState<{ seleksiTerbuka: boolean; lulus: boolean } | null>(null);

  useEffect(() => {
    let batal = false;
    fetch("/api/siswa/akses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!batal && d) setAkses({ seleksiTerbuka: !!d.seleksiTerbuka, lulus: !!d.lulus });
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  const kunciSeleksi = akses ? !akses.seleksiTerbuka : false;
  const kunciBayar = akses ? !akses.lulus : false;

  const item = (key: SiswaMenu, href: string, label: string, icon: React.ReactNode, extra?: React.ReactNode) => (
    <button
      type="button"
      className={`${active === key ? "active" : ""} ${(key === "seleksi" && kunciSeleksi) || (key === "pembayaran" && kunciBayar) ? "terkunci" : ""}`}
      aria-current={active === key ? "page" : undefined}
      onClick={() => active !== key && router.push(href)}
    >
      {icon}
      <span>{label}</span>
      {extra}
    </button>
  );

  return (
    <aside className="bd-side tight">
      <div className="bd-logo">
        <span>SPMB</span>
        <small>Sistem Penerimaan<br />Murid Baru</small>
      </div>
      <nav className="bd-nav tight">
        {item("dashboard", "/dashboard/siswa", "Dashboard", <HomeFill size={36} />)}
        {item("biodata", "/dashboard/siswa/biodata", "Formulir Pendaftaran", <UserIcon size={30} />)}
        {item("seleksi", "/dashboard/siswa/seleksi", "Seleksi", <ClipboardList size={38} />, kunciSeleksi ? <span className="bd-lock" aria-label="Terkunci"><Lock size={16} /></span> : null)}
        {item("pembayaran", "/dashboard/siswa/pembayaran", "Pembayaran", <WalletIcon size={38} />, kunciBayar ? <span className="bd-lock" aria-label="Terkunci"><Lock size={16} /></span> : null)}
        {item("hasil", "/dashboard/siswa/hasil", "Hasil Seleksi", <ClipboardChart size={36} />)}
      </nav>
      <button type="button" className="bd-out" onClick={onLogout}>
        <LogoutIcon size={44} />
        <span>Keluar</span>
      </button>
    </aside>
  );
}
