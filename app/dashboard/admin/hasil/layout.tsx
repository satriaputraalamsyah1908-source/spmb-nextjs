"use client";

// Menyambungkan tombol "Export Data" di halaman Hasil Seleksi admin ke jendela export surat (PDF / Word).
// Halaman hasil/page.tsx sendiri tidak diubah.
import { useEffect, useState } from "react";
import ExportSuratHasil from "../../../components/ExportSuratHasil";

export default function HasilAdminLayout({ children }: { children: React.ReactNode }) {
  const [buka, setBuka] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const tombol = (e.target as HTMLElement | null)?.closest?.("button");
      if (tombol && /export\s*data/i.test(tombol.textContent ?? "")) {
        e.preventDefault();
        e.stopPropagation(); // hentikan fungsi export lama (CSV)
        setBuka(true);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <>
      {children}
      <ExportSuratHasil open={buka} onClose={() => setBuka(false)} />
    </>
  );
}
