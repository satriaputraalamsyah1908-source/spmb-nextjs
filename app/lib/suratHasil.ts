// Pembuat "Surat Pernyataan Hasil Seleksi" (dipakai di browser: unduh Word / cetak PDF).

export const NAMA_SEKOLAH = "SMK Citra Negara"; // ganti kalau nama resmi sekolah berbeda
// Isi bagian kop surat (kosongkan "" kalau tidak mau ditampilkan):
export const KOP_ALAMAT = ""; // contoh: "Jl. Contoh No. 1, Kota, Provinsi 12345"
export const KOP_KONTAK = ""; // contoh: "Telp. (021) 123456 | Email: info@sekolah.sch.id"
export const KOP_LOGO = "/images/logo.png"; // file di folder public

export type DataSurat = {
  id: number;
  nomor: string;
  nama: string;
  nisn: string;
  jurusan: string;
  nilai: number | null;
  hasil: "lulus" | "tidak_lulus";
  keterangan: string | null;
  tanggal_seleksi: string | null;
};
export type Penandatangan = { nama: string; nip: string; jabatan: string };

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function tglPanjang(d: Date) {
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}
function tglDariYmd(ymd: string | null) {
  if (!ymd) return "-";
  const [y, m, d] = ymd.split("-").map(Number);
  return y && m && d ? `${d} ${BULAN[m - 1]} ${y}` : ymd;
}
const nilaiTeks = (n: number | null) => (n === null ? "-" : String(n).replace(".", ","));

// Kop surat (logo + nama panitia/sekolah + garis ganda). Dipakai surat hasil seleksi & laporan kepsek.
export function kopSurat(logoUrl: string, tahun: number) {
  return `<table style="width:100%;border-collapse:collapse;border-bottom:4px double #000;margin-bottom:18px">
    <tr>
      <td style="width:90px;padding:0 0 8px;vertical-align:middle">${
        logoUrl ? `<img src="${esc(logoUrl)}" alt="" style="width:80px;height:80px;object-fit:contain" onerror="this.style.display='none'">` : ""
      }</td>
      <td style="text-align:center;padding:0 0 8px;vertical-align:middle">
        <div style="font-size:11pt;font-weight:bold">PANITIA SISTEM PENERIMAAN MURID BARU (SPMB)</div>
        <div style="font-size:19pt;font-weight:bold;line-height:1.2">${esc(NAMA_SEKOLAH.toUpperCase())}</div>
        <div style="font-size:10pt">Tahun Ajaran ${tahun}/${tahun + 1}</div>
        ${KOP_ALAMAT ? `<div style="font-size:10pt">${esc(KOP_ALAMAT)}</div>` : ""}
        ${KOP_KONTAK ? `<div style="font-size:10pt">${esc(KOP_KONTAK)}</div>` : ""}
      </td>
      <td style="width:90px"></td>
    </tr>
  </table>`;
}

function satuSurat(s: DataSurat, ttd: Penandatangan, tgl: Date, terakhir: boolean, logoUrl: string) {
  const lulus = s.hasil === "lulus";
  const tahun = tgl.getFullYear();
  const status = lulus ? "LULUS" : "TIDAK LULUS";
  const baris = (k: string, v: string) =>
    `<tr><td style="width:170px;padding:2px 0">${k}</td><td style="width:14px">:</td><td><b>${esc(v)}</b></td></tr>`;

  return `
<div style="${terakhir ? "" : "page-break-after:always;"}font-family:'Times New Roman',serif;font-size:12pt;line-height:1.5;color:#000">
  ${kopSurat(logoUrl, tahun)}

  <div style="text-align:center;margin-bottom:4px"><b><u>SURAT PERNYATAAN HASIL SELEKSI</u></b></div>
  <div style="text-align:center;margin-bottom:18px">Nomor: HS/${esc(s.nomor)}/${tahun}</div>

  <p>Yang bertanda tangan di bawah ini, Panitia Sistem Penerimaan Murid Baru (SPMB) ${esc(NAMA_SEKOLAH)}, menyatakan bahwa:</p>

  <table style="margin:8px 0 8px 30px;border-collapse:collapse">
    ${baris("Nama Lengkap", s.nama)}
    ${baris("Nomor Pendaftaran", s.nomor)}
    ${baris("NISN", s.nisn)}
    ${baris("Program Keahlian Pilihan", s.jurusan)}
    ${baris("Tanggal Seleksi", tglDariYmd(s.tanggal_seleksi))}
    ${baris("Nilai Seleksi", nilaiTeks(s.nilai))}
  </table>

  <p style="text-align:justify">
    telah mengikuti seluruh rangkaian seleksi penerimaan murid baru ${esc(NAMA_SEKOLAH)} Tahun Ajaran ${tahun}/${tahun + 1},
    dan berdasarkan hasil penilaian panitia yang bersangkutan dinyatakan
    <b>${status}</b> dengan perolehan nilai seleksi sebesar <b>${nilaiTeks(s.nilai)}</b>.
  </p>
  ${s.keterangan ? `<p style="text-align:justify">Keterangan: ${esc(s.keterangan)}.</p>` : ""}
  <p style="text-align:justify">
    ${
      lulus
        ? "Calon murid yang bersangkutan berhak melanjutkan ke tahap berikutnya sesuai ketentuan dan jadwal yang ditetapkan oleh sekolah."
        : "Demikian hasil seleksi ini disampaikan. Calon murid yang bersangkutan belum dapat diterima pada tahap penerimaan ini."
    }
    Surat pernyataan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.
  </p>

  <table style="width:100%;margin-top:30px;border-collapse:collapse"><tr>
    <td style="width:50%"></td>
    <td style="text-align:center">
      ${esc(tglPanjang(tgl))}<br>${esc(ttd.jabatan)}<br><br><br><br><br>
      <b><u>${esc(ttd.nama)}</u></b>${ttd.nip ? `<br>NIP. ${esc(ttd.nip)}` : ""}
    </td>
  </tr></table>
</div>`;
}

export function bungkusDokumen(isi: string, judul: string) {
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${esc(judul)}</title>
<style>@page{size:21cm 29.7cm;margin:2.2cm 2.5cm}body{margin:0}</style></head>
<body>${isi}</body></html>`;
}

export function bangunDokumen(daftar: DataSurat[], ttd: Penandatangan, tgl = new Date(), logoUrl = "", judul = "Surat Pernyataan Hasil Seleksi") {
  const isi = daftar.map((s, i) => satuSurat(s, ttd, tgl, i === daftar.length - 1, logoUrl)).join("\n");
  return bungkusDokumen(isi, judul);
}

type FilePicker = {
  showSaveFilePicker?: (o: {
    suggestedName: string;
    startIn?: string;
    types?: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<{ createWritable: () => Promise<{ write: (b: Blob) => Promise<void>; close: () => Promise<void> }> }>;
};

// Simpan Word: di Chrome/Edge muncul jendela "Simpan sebagai" yang langsung terbuka di folder Documents.
// Kalau browser tidak mendukung, file diunduh biasa (ke folder Downloads bawaan browser).
export async function unduhWord(daftar: DataSurat[], ttd: Penandatangan): Promise<"tersimpan" | "diunduh" | "batal"> {
  const html = "\ufeff" + bangunDokumen(daftar, ttd);
  const blob = new Blob([html], { type: "application/msword" });
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const nama = `Surat-Hasil-Seleksi-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.doc`;

  const pick = (window as unknown as FilePicker).showSaveFilePicker;
  if (pick) {
    try {
      const h = await pick.call(window, {
        suggestedName: nama,
        startIn: "documents",
        types: [{ description: "Dokumen Word", accept: { "application/msword": [".doc"] } }],
      });
      const w = await h.createWritable();
      await w.write(blob);
      await w.close();
      return "tersimpan";
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return "batal";
      /* gagal selain dibatalkan -> pakai unduhan biasa */
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "diunduh";
}

// Buka jendela cetak berisi dokumen HTML (di dialog cetak pilih "Simpan sebagai PDF").
// Nama file PDF otomatis diambil dari judul dokumen.
export function bukaCetak(html: string) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  // tunggu logo selesai dimuat sebelum dialog cetak muncul
  const cetak = () => w.print();
  const img = w.document.querySelector("img");
  if (img && !img.complete) {
    img.addEventListener("load", () => setTimeout(cetak, 150));
    img.addEventListener("error", () => setTimeout(cetak, 150));
    setTimeout(cetak, 2500);
  } else setTimeout(cetak, 400);
  return true;
}

export const urlLogo = () => (KOP_LOGO ? `${window.location.origin}${KOP_LOGO}` : "");

export function namaBerkas(awal: string) {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${awal}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

export function cetakPdf(daftar: DataSurat[], ttd: Penandatangan) {
  const d = new Date();
  return bukaCetak(bangunDokumen(daftar, ttd, d, urlLogo(), namaBerkas("Surat-Hasil-Seleksi")));
}
