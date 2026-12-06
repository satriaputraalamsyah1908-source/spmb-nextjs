"use client";

import { useState } from "react";

// Logo jurusan: taruh file di public/images/jurusan/<kode>.png (mis. tjkt.png).
// Kalau filenya belum ada, otomatis tampil lencana berisi singkatan.
export default function JurusanLogo({ kode, className = "inf-logo" }: { kode: string; className?: string }) {
  const [ada, setAda] = useState(true);
  return (
    <div className={className} aria-hidden>
      {ada ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/images/jurusan/${kode.toLowerCase()}.png`} alt="" onError={() => setAda(false)} />
      ) : (
        <span>{kode}</span>
      )}
    </div>
  );
}
