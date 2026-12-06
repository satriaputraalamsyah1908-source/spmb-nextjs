// Laporan untuk Kepala Sekolah (cetak PDF): Laporan Data Siswa & Laporan Dana Masuk.
import { NAMA_SEKOLAH, bukaCetak, bungkusDokumen, esc, kopSurat, namaBerkas, tglPanjang, urlLogo, type Penandatangan } from "./suratHasil";

export type PendaftarLap = {
  id: number;
  nama: string;
  nisn: string;
  jurusan: string;
  status: "terdaftar" | "terverifikasi" | "lolos";
  nilai: string | number | null;
  dibuat_pada: string;
};
export type BayarLap = {
  biodata_id: number | null;
  daftar_pada: string | null;
  nama: string;
  jurusan: string | null;
  metode: string;
  tipe: "bank" | "ewallet" | "qris";
  nominal: number;
  tanggal_bayar: string;
  status: "menunggu" | "terverifikasi" | "ditolak";
};

const rp = (n: number) => "Rp " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const tgl = (ymd: string) => ymd.split("-").reverse().join("/");
const noDaftar = (id: number | null, iso: string | null) =>
  id && iso ? `SPMB${new Date(iso).getFullYear() % 100 || 26}${String(id).padStart(6, "0")}` : "-";

const GAYA = `font-family:'Times New Roman',serif;font-size:11pt;line-height:1.45;color:#000`;
const th = `border:1px solid #000;padding:4px 6px;background:#e6e6e6;font-size:10pt`;
const td = `border:1px solid #000;padding:3px 6px;font-size:10pt`;

function tabel(kepala: string[], baris: string[][], ratakanan: number[] = [], total?: string[]) {
  const sel = (v: string, i: number, gaya: string) =>
    `<td style="${gaya}${ratakanan.includes(i) ? ";text-align:right" : ""}">${v}</td>`;
  return `<table style="width:100%;border-collapse:collapse;margin:6px 0 14px">
    <thead><tr>${kepala.map((k) => `<th style="${th}">${k}</th>`).join("")}</tr></thead>
    <tbody>${baris.map((r) => `<tr>${r.map((v, i) => sel(v, i, td)).join("")}</tr>`).join("")}
    ${total ? `<tr>${total.map((v, i) => sel(`<b>${v}</b>`, i, td + ";background:#f3f3f3")).join("")}</tr>` : ""}
    </tbody></table>`;
}

function ttdBlok(ttd: Penandatangan, d: Date) {
  return `<table style="width:100%;margin-top:26px;border-collapse:collapse;page-break-inside:avoid"><tr>
    <td style="width:55%"></td>
    <td style="text-align:center;font-size:11pt">${esc(tglPanjang(d))}<br>${esc(ttd.jabatan)}<br><br><br><br><br>
    <b><u>${esc(ttd.nama)}</u></b>${ttd.nip ? `<br>NIP. ${esc(ttd.nip)}` : ""}</td></tr></table>`;
}

function judul(j: string, sub: string) {
  return `<div style="text-align:center;margin-bottom:14px"><b><u>${j}</u></b><br><span style="font-size:10pt">${sub}</span></div>`;
}

/* ---------------- Laporan Data Siswa ---------------- */
export function cetakLaporanSiswa(data: PendaftarLap[], ttd: Penandatangan) {
  const d = new Date();
  const tahun = d.getFullYear();
  const lolos = data.filter((x) => x.status === "lolos").length;
  const proses = data.filter((x) => x.status === "terverifikasi").length;
  const belum = data.filter((x) => x.status === "terdaftar").length;
  const label = { lolos: "Diterima", terverifikasi: "Dalam Proses", terdaftar: "Belum Diterima" };

  const jur = new Map<string, { total: number; lolos: number }>();
  for (const x of data) {
    const j = jur.get(x.jurusan) ?? { total: 0, lolos: 0 };
    j.total++;
    if (x.status === "lolos") j.lolos++;
    jur.set(x.jurusan, j);
  }
  const urut = [...data].sort((a, b) => a.id - b.id);

  const isi = `<div style="${GAYA}">
  ${kopSurat(urlLogo(), tahun)}
  ${judul("LAPORAN DATA SISWA PENDAFTAR", `Penerimaan Murid Baru ${esc(NAMA_SEKOLAH)} Tahun Ajaran ${tahun}/${tahun + 1}`)}
  <p style="text-align:justify">Kepada Yth. Kepala Sekolah, berikut laporan data calon murid yang telah mendaftar pada Sistem Penerimaan Murid Baru (SPMB) ${esc(NAMA_SEKOLAH)} per tanggal ${esc(tglPanjang(d))}.</p>

  <b>A. Ringkasan</b>
  ${tabel(["Keterangan", "Jumlah"], [
    ["Total pendaftar", String(data.length)],
    ["Diterima", String(lolos)],
    ["Dalam proses (terverifikasi)", String(proses)],
    ["Belum diterima (belum diverifikasi)", String(belum)],
  ], [1])}

  <b>B. Rekap per Program Keahlian</b>
  ${tabel(["Program Keahlian", "Pendaftar", "Diterima"], [...jur.entries()].map(([k, v]) => [esc(k), String(v.total), String(v.lolos)]), [1, 2], ["Jumlah", String(data.length), String(lolos)])}

  <b>C. Daftar Siswa Pendaftar</b>
  ${tabel(["No", "No. Pendaftaran", "Nama", "NISN", "Program Keahlian", "Nilai", "Status"], urut.map((x, i) => [
    String(i + 1),
    noDaftar(x.id, x.dibuat_pada),
    esc(x.nama),
    esc(x.nisn),
    esc(x.jurusan),
    x.nilai === null || x.nilai === "" ? "-" : String(x.nilai).replace(".", ","),
    label[x.status],
  ]), [0, 5])}

  <p style="text-align:justify">Demikian laporan ini dibuat berdasarkan data pada sistem SPMB untuk dipergunakan sebagaimana mestinya.</p>
  ${ttdBlok(ttd, d)}
  </div>`;
  return bukaCetak(bungkusDokumen(isi, namaBerkas("Laporan-Data-Siswa")));
}

/* ---------------- Laporan Dana Masuk ---------------- */
export function cetakLaporanDana(data: BayarLap[], ttd: Penandatangan) {
  const d = new Date();
  const tahun = d.getFullYear();
  const ok = data.filter((x) => x.status === "terverifikasi").sort((a, b) => a.tanggal_bayar.localeCompare(b.tanggal_bayar));
  const tunggu = data.filter((x) => x.status === "menunggu");
  const tolak = data.filter((x) => x.status === "ditolak");
  const total = ok.reduce((a, x) => a + x.nominal, 0);
  const periode = ok.length ? `${tgl(ok[0].tanggal_bayar)} s.d. ${tgl(ok[ok.length - 1].tanggal_bayar)}` : "-";

  const grup = (kunci: (x: BayarLap) => string) => {
    const m = new Map<string, { n: number; rp: number }>();
    for (const x of ok) {
      const k = kunci(x) || "-";
      const v = m.get(k) ?? { n: 0, rp: 0 };
      v.n++;
      v.rp += x.nominal;
      m.set(k, v);
    }
    return [...m.entries()].map(([k, v]) => [esc(k), String(v.n), rp(v.rp)]);
  };
  const namaTipe = (t: string) => (t === "bank" ? "Transfer Bank" : t === "qris" ? "QRIS" : "E-Wallet");

  const isi = `<div style="${GAYA}">
  ${kopSurat(urlLogo(), tahun)}
  ${judul("LAPORAN DANA PENDAFTARAN MASUK", `Penerimaan Murid Baru ${esc(NAMA_SEKOLAH)} Tahun Ajaran ${tahun}/${tahun + 1}`)}
  <p style="text-align:justify">Kepada Yth. Kepala Sekolah, berikut laporan dana pendaftaran (biaya masuk jurusan dan seleksi) yang telah masuk dan diverifikasi pada SPMB ${esc(NAMA_SEKOLAH)} per tanggal ${esc(tglPanjang(d))}. Periode pembayaran: ${periode}.</p>

  <b>A. Ringkasan</b>
  ${tabel(["Keterangan", "Jumlah"], [
    ["Total dana masuk (terverifikasi)", `<b>${rp(total)}</b>`],
    ["Jumlah pembayar terverifikasi", `${ok.length} siswa`],
    ["Rata-rata per pembayar", ok.length ? rp(total / ok.length) : "-"],
    ["Menunggu verifikasi", `${tunggu.length} pembayaran (${rp(tunggu.reduce((a, x) => a + x.nominal, 0))})`],
    ["Ditolak", `${tolak.length} pembayaran`],
  ], [1])}

  <b>B. Rekap per Metode Pembayaran</b>
  ${tabel(["Metode", "Jumlah", "Nominal"], grup((x) => `${x.metode.toUpperCase()} (${namaTipe(x.tipe)})`), [1, 2], ["Total", String(ok.length), rp(total)])}

  <b>C. Rekap per Program Keahlian</b>
  ${tabel(["Program Keahlian", "Jumlah", "Nominal"], grup((x) => x.jurusan ?? ""), [1, 2], ["Total", String(ok.length), rp(total)])}

  <b>D. Rincian Pembayaran Terverifikasi</b>
  ${
    ok.length
      ? tabel(["No", "Tgl Bayar", "No. Pendaftaran", "Nama", "Metode", "Nominal"], ok.map((x, i) => [
          String(i + 1),
          tgl(x.tanggal_bayar),
          noDaftar(x.biodata_id, x.daftar_pada),
          esc(x.nama),
          esc(x.metode.toUpperCase()),
          rp(x.nominal),
        ]), [0, 5], ["", "", "", "", "Total", rp(total)])
      : "<p><i>Belum ada pembayaran yang terverifikasi.</i></p>"
  }

  <p style="text-align:justify">Demikian laporan ini dibuat berdasarkan data pembayaran pada sistem SPMB untuk dipergunakan sebagaimana mestinya.</p>
  ${ttdBlok(ttd, d)}
  </div>`;
  return bukaCetak(bungkusDokumen(isi, namaBerkas("Laporan-Dana-Masuk")));
}
