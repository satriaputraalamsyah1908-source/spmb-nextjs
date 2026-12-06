"use client";

// Jendela "Export Data" Hasil Seleksi (admin): surat pernyataan hasil seleksi lulus / tidak lulus.
import { useEffect, useMemo, useState } from "react";
import { cetakPdf, unduhWord, type DataSurat, type Penandatangan } from "../lib/suratHasil";
import "../styles/exportsurat.css";

type Data = { daftar: DataSurat[]; belumDiputuskan: number; penandatangan: Penandatangan };
type Filter = "semua" | "lulus" | "tidak_lulus";

export default function ExportSuratHasil({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [dipilih, setDipilih] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!open) return;
    let batal = false;
    setData(null);
    setError("");
    setOk("");
    (async () => {
      try {
        const res = await fetch("/api/admin/hasil/surat", { cache: "no-store" });
        const json = await res.json();
        if (batal) return;
        if (!res.ok) {
          setError(json.error ?? "Gagal memuat data.");
          return;
        }
        setData(json);
        setDipilih(new Set((json.daftar as DataSurat[]).map((x) => x.id)));
      } catch {
        if (!batal) setError("Gagal memuat data. Pastikan MySQL di Laragon sudah Start.");
      }
    })();
    return () => {
      batal = true;
    };
  }, [open]);

  const tampil = useMemo(() => (data?.daftar ?? []).filter((x) => filter === "semua" || x.hasil === filter), [data, filter]);
  const terpilih = tampil.filter((x) => dipilih.has(x.id));

  if (!open) return null;

  const toggle = (id: number) =>
    setDipilih((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const semuaTerpilih = tampil.length > 0 && terpilih.length === tampil.length;
  const pilihSemua = () =>
    setDipilih((s) => {
      const n = new Set(s);
      for (const x of tampil) {
        if (semuaTerpilih) n.delete(x.id);
        else n.add(x.id);
      }
      return n;
    });

  return (
    <div className="ex-bg" role="presentation" onClick={onClose}>
      <div className="ex-box" role="dialog" aria-modal="true" aria-label="Export surat hasil seleksi" onClick={(e) => e.stopPropagation()}>
        <h2>Export Surat Hasil Seleksi</h2>
        <p className="ex-sub">
          Surat pernyataan bahwa pendaftar dinyatakan lulus / tidak lulus seleksi beserta nilainya. Satu surat per pendaftar
          (satu halaman).
        </p>

        {error && <p className="ex-err">{error}</p>}
        {ok && <p className="ex-ok">{ok}</p>}
        {!data && !error && <p className="ex-info">Memuat data...</p>}

        {data && (
          <>
            {data.daftar.length === 0 ? (
              <p className="ex-info">
                Belum ada pendaftar yang sudah diputuskan lulus / tidak lulus, jadi belum ada surat yang bisa dibuat.
                Tetapkan hasilnya dulu lewat tombol Edit di tabel.
              </p>
            ) : (
              <>
                <div className="ex-filter" role="radiogroup" aria-label="Filter hasil">
                  {(
                    [
                      ["semua", "Semua"],
                      ["lulus", "Lulus"],
                      ["tidak_lulus", "Tidak Lulus"],
                    ] as [Filter, string][]
                  ).map(([k, t]) => (
                    <button key={k} type="button" className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>
                      {t}
                    </button>
                  ))}
                </div>

                <div className="ex-list">
                  <label className="ex-all">
                    <input type="checkbox" checked={semuaTerpilih} onChange={pilihSemua} /> Pilih semua ({tampil.length})
                  </label>
                  {tampil.map((x) => (
                    <label key={x.id} className="ex-row">
                      <input type="checkbox" checked={dipilih.has(x.id)} onChange={() => toggle(x.id)} />
                      <span>
                        <b>{x.nama}</b>
                        <small>
                          {x.nomor} · Nilai {x.nilai === null ? "-" : String(x.nilai).replace(".", ",")}
                        </small>
                      </span>
                      <em className={x.hasil === "lulus" ? "ok" : "no"}>{x.hasil === "lulus" ? "Lulus" : "Tidak Lulus"}</em>
                    </label>
                  ))}
                </div>
              </>
            )}

            {data.belumDiputuskan > 0 && (
              <p className="ex-note">
                {data.belumDiputuskan} pendaftar belum diputuskan (masih Menunggu) dan tidak ikut dibuatkan surat.
              </p>
            )}

            <div className="ex-act">
              <button type="button" className="tutup" onClick={onClose}>
                Tutup
              </button>
              <button
                type="button"
                className="alt"
                disabled={terpilih.length === 0}
                onClick={async () => {
                  const r = await unduhWord(terpilih, data.penandatangan);
                  setError("");
                  if (r === "tersimpan") setOk("Surat Word berhasil disimpan.");
                  else if (r === "diunduh") setOk("Surat Word diunduh ke folder unduhan browser kamu.");
                }}
              >
                Unduh Word
              </button>
              <button
                type="button"
                className="utama"
                disabled={terpilih.length === 0}
                onClick={() => {
                  setOk("");
                  if (!cetakPdf(terpilih, data.penandatangan)) setError("Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.");
                  else setError("");
                }}
              >
                Cetak PDF ({terpilih.length})
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
