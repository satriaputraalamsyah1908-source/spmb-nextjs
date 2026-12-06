// Data jurusan (dipakai halaman Informasi & halaman detail tiap jurusan).
export type Butir = { t: string; sub?: string[] };
export type Daftar = { intro?: string; urut: boolean; butir: Butir[]; penutup?: string };
export type Jurusan = {
  slug: string; // alamat: /informasi/<slug>
  kode: string;
  biaya: number; // biaya jurusan ini (Rp), dibayar setelah siswa dinyatakan lulus seleksi
  logo: boolean; // ada file logo di public/images/jurusan/<kode>.png
  namaKartu: string; // judul di kartu daftar jurusan
  judul: string; // judul di halaman detail
  warnaKartu: string;
  warnaDetail: string;
  formulir?: string; // nama persis di formulir pendaftaran (kalau sudah bisa dipilih)
  pengantar: string[];
  belajar: Daftar;
  prospek: Daftar;
};

export const JURUSAN_INFO: Jurusan[] = [
  {
    slug: "tjkt",
    kode: "TJKT",
    biaya: 2250000,
    logo: true,
    namaKartu: "Teknik Komputer Dan Jaringan Telekomunikasi",
    judul: "Teknik Jaringan Dan Telekomunikasi (TJKT)",
    warnaKartu: "#12739a",
    warnaDetail: "#116797",
    formulir: "Teknik Komputer dan Jaringan Telekomunikasi",
    pengantar: [
      "Bidang studi Teknik Jaringan Komputer dan Telekomunikasi adalah program pendidikan yang dirancang untuk mempersiapkan siswa dengan pengetahuan dan keterampilan praktis dalam bidang jaringan komputer dan telekomunikasi. Program ini bertujuan untuk menghasilkan lulusan yang siap kerja di industri teknologi informasi dan komunikasi.",
    ],
    belajar: {
      urut: true,
      butir: [
        { t: "Dasar-dasar Teknologi Informasi dan Komunikasi:", sub: ["Pengenalan perangkat keras dan perangkat lunak komputer.", "Prinsip dasar jaringan komputer, termasuk jenis-jenis jaringan dan topologi jaringan."] },
        { t: "Jaringan Lokal (LAN):", sub: ["Desain, instalasi, dan konfigurasi jaringan lokal.", "Penggunaan perangkat jaringan seperti hub, switch, dan router."] },
        { t: "Jaringan Area Luas (WAN):", sub: ["Konsep dan teknologi jaringan area luas.", "Pengenalan dan penggunaan protokol jaringan seperti TCP/IP."] },
        { t: "Keamanan Jaringan:", sub: ["Teknik dasar untuk melindungi jaringan dari ancaman keamanan.", "Penggunaan firewall dan perangkat keamanan lainnya."] },
        { t: "Teknologi Nirkabel:", sub: ["Dasar-dasar komunikasi nirkabel dan konfigurasi jaringan Wi-Fi.", "Pengenalan teknologi mobile dan jaringan seluler."] },
        { t: "Pemrograman Dasar:", sub: ["Pengenalan bahasa pemrograman yang relevan untuk jaringan seperti Python atau JavaScript.", "Penggunaan skrip untuk otomasi tugas jaringan."] },
        { t: "Manajemen Jaringan:", sub: ["Pemeliharaan dan troubleshooting jaringan.", "Penggunaan alat monitoring jaringan."] },
        { t: "Sistem Telekomunikasi:", sub: ["Pengenalan teknologi komunikasi analog dan digital.", "Dasar-dasar sistem telepon dan VoIP."] },
      ],
    },
    prospek: {
      intro: "Lulusan SMK dengan bidang studi Teknik Jaringan Komputer dan Telekomunikasi memiliki berbagai prospek karir, antara lain:",
      urut: true,
      butir: [
        { t: "Teknisi Jaringan:", sub: ["Menginstal, mengkonfigurasi, dan memelihara jaringan komputer di perusahaan atau institusi."] },
        { t: "Administrator Jaringan:", sub: ["Mengelola dan mengawasi operasi harian jaringan komputer."] },
        { t: "Teknisi Telekomunikasi:", sub: ["Bekerja dengan sistem telekomunikasi, termasuk instalasi dan pemeliharaan jaringan telepon dan internet."] },
        { t: "Spesialis Keamanan Jaringan:", sub: ["Bertanggung jawab atas keamanan dan proteksi jaringan dari ancaman."] },
        { t: "Teknisi IT:", sub: ["Memberikan dukungan teknis dan menyelesaikan masalah terkait jaringan dan sistem komputer."] },
      ],
      penutup: "Dengan mempersiapkan diri dalam aspek-aspek ini, siswa di bidang studi Teknik Jaringan Komputer dan Telekomunikasi dapat mengembangkan keterampilan yang diperlukan untuk berhasil di industri teknologi informasi dan komunikasi.",
    },
  },
  {
    slug: "dkv",
    kode: "DKV",
    biaya: 2000000,
    logo: true,
    namaKartu: "Desain Komunikasi Visual",
    judul: "Desain Komunikasi Visual (DKV)",
    warnaKartu: "#5c1a1a",
    warnaDetail: "#6a0000",
    formulir: "Desain Komunikasi dan Visual",
    pengantar: [
      "Bidang studi Desain Komunikasi Visual adalah program pendidikan yang fokus pada pengembangan keterampilan dalam menciptakan karya visual yang efektif untuk komunikasi. Program ini mencakup berbagai aspek desain grafis, ilustrasi, fotografi, animasi, dan multimedia untuk mempersiapkan siswa menjadi profesional kreatif yang mampu bekerja di industri kreatif dan media.",
    ],
    // Catatan: di desain, daftar materi DKV masih salinan materi TJKT (jaringan). Diganti materi DKV yang sesuai.
    belajar: {
      urut: true,
      butir: [
        { t: "Dasar-dasar Desain:", sub: ["Elemen dan prinsip desain: garis, bentuk, warna, dan komposisi.", "Teori warna dan tipografi."] },
        { t: "Desain Grafis:", sub: ["Penggunaan perangkat lunak desain seperti Adobe Photoshop, Illustrator, atau CorelDRAW.", "Pembuatan poster, brosur, spanduk, dan desain kemasan."] },
        { t: "Ilustrasi:", sub: ["Teknik menggambar dan sketsa.", "Ilustrasi digital dan pembuatan karakter."] },
        { t: "Fotografi:", sub: ["Teknik dasar kamera, pencahayaan, dan komposisi foto.", "Penyuntingan (editing) foto."] },
        { t: "Videografi dan Animasi:", sub: ["Teknik pengambilan gambar dan penyuntingan video.", "Dasar-dasar motion graphic dan animasi 2D."] },
        { t: "Desain Web dan UI/UX:", sub: ["Prinsip desain tampilan web dan aplikasi.", "Pembuatan wireframe dan prototipe dengan alat seperti Figma."] },
        { t: "Identitas Visual dan Branding:", sub: ["Perancangan logo dan identitas merek.", "Penyusunan panduan penggunaan identitas visual."] },
        { t: "Periklanan dan Komunikasi Visual:", sub: ["Konsep kampanye dan penulisan naskah iklan (copywriting).", "Perancangan konten untuk media cetak, digital, dan media sosial."] },
      ],
    },
    prospek: {
      intro: "Lulusan SMK dengan bidang studi Desain Komunikasi Visual memiliki berbagai prospek karir, antara lain:",
      urut: true,
      butir: [
        { t: "Desainer Grafis:", sub: ["Membuat desain untuk materi cetak dan digital seperti poster, brosur, iklan, dan media sosial."] },
        { t: "Ilustrator:", sub: ["Menghasilkan ilustrasi untuk buku, majalah, komik, dan media lainnya."] },
        { t: "Fotografer:", sub: ["Mengambil dan mengedit foto untuk berbagai keperluan seperti periklanan, jurnalistik, dan seni."] },
        { t: "Animator:", sub: ["Membuat animasi untuk film, televisi, video game, dan media digital lainnya."] },
        { t: "Desainer Web:", sub: ["Merancang dan mengembangkan tampilan serta interaksi situs web."] },
        { t: "Videografer/Editor Video:", sub: ["Mengambil, mengedit, dan memproduksi video untuk berbagai keperluan."] },
        { t: "Desainer Identitas Visual:", sub: ["Membuat identitas visual untuk perusahaan atau produk, termasuk logo dan kemasan."] },
      ],
      penutup: "Dengan mempersiapkan diri dalam aspek-aspek ini, siswa di bidang studi Desain Komunikasi Visual dapat mengembangkan keterampilan yang diperlukan untuk berhasil di industri kreatif dan media.",
    },
  },
  {
    slug: "mplb",
    kode: "MPLB",
    biaya: 1500000,
    logo: true,
    namaKartu: "Manajemen Perkantoran Layanan Bisnis",
    judul: "Manajemen Perkantoran Layanan Bisnis (MPLB)",
    warnaKartu: "#b08f19",
    warnaDetail: "#c18200",
    formulir: "Manajemen Perkantoran dan Layanan Bisnis",
    pengantar: [
      "Bidang studi Manajemen Perkantoran dan Layanan Bisnis adalah program pendidikan yang dirancang untuk mempersiapkan siswa dengan pengetahuan dan keterampilan praktis dalam mengelola administrasi perkantoran dan memberikan layanan bisnis yang efektif. Program ini bertujuan untuk menghasilkan lulusan yang siap kerja di berbagai jenis perusahaan dan organisasi, baik di sektor publik maupun swasta.",
    ],
    belajar: {
      urut: true,
      butir: [
        { t: "Dasar-dasar Manajemen Perkantoran:", sub: ["Prinsip-prinsip dasar manajemen dan administrasi perkantoran.", "Struktur organisasi dan fungsi manajemen."] },
        { t: "Administrasi Perkantoran:", sub: ["Teknik dan prosedur administrasi perkantoran.", "Pengelolaan surat-menyurat, pengarsipan, dan dokumentasi."] },
        { t: "Teknologi Perkantoran:", sub: ["Penggunaan perangkat lunak perkantoran seperti Microsoft Office (Word, Excel, PowerPoint).", "Pengelolaan basis data dan sistem informasi manajemen."] },
        { t: "Komunikasi Bisnis:", sub: ["Teknik komunikasi yang efektif dalam lingkungan bisnis.", "Penulisan laporan bisnis, memo, dan korespondensi profesional."] },
        { t: "Layanan Pelanggan:", sub: ["Prinsip-prinsip layanan pelanggan yang baik.", "Teknik menangani keluhan dan meningkatkan kepuasan pelanggan."] },
        { t: "Manajemen Waktu dan Produktivitas:", sub: ["Teknik manajemen waktu dan pengaturan prioritas kerja.", "Penggunaan alat bantu manajemen waktu seperti kalender digital dan aplikasi to-do list."] },
        { t: "Keuangan dan Akuntansi Dasar:", sub: ["Pengantar dasar akuntansi dan pengelolaan keuangan.", "Pembuatan dan pengelolaan anggaran, serta pelaporan keuangan sederhana."] },
        { t: "Sumber Daya Manusia:", sub: ["Pengelolaan sumber daya manusia termasuk rekrutmen, seleksi, dan pengembangan karyawan.", "Prinsip-prinsip dasar manajemen sumber daya manusia."] },
      ],
    },
    prospek: {
      intro: "Lulusan SMK dengan bidang studi Manajemen Perkantoran dan Layanan Bisnis memiliki berbagai prospek karir, antara lain:",
      urut: true,
      butir: [
        { t: "Staf Administrasi:", sub: ["Mengelola tugas-tugas administratif di perusahaan atau organisasi."] },
        { t: "Sekretaris:", sub: ["Mendukung manajemen dengan tugas-tugas administrasi dan pengorganisasian."] },
        { t: "Resepsionis:", sub: ["Menangani tugas-tugas resepsionis, termasuk menyambut tamu dan mengelola panggilan telepon."] },
        { t: "Staf Layanan Pelanggan:", sub: ["Menangani keluhan dan pertanyaan pelanggan, serta memberikan layanan yang memuaskan."] },
        { t: "Asisten Manajer:", sub: ["Membantu manajer dalam mengelola operasional harian dan proyek-proyek khusus."] },
        { t: "Staf Pengarsipan:", sub: ["Mengelola dokumen dan sistem pengarsipan di perusahaan."] },
      ],
      penutup: "Dengan mempersiapkan diri dalam aspek-aspek ini, siswa di bidang studi Manajemen Perkantoran dan Layanan Bisnis dapat mengembangkan keterampilan yang diperlukan untuk berhasil di berbagai posisi administrasi dan manajemen di berbagai sektor industri.",
    },
  },
  {
    slug: "pplg",
    kode: "PPLG",
    biaya: 2500000,
    logo: true,
    namaKartu: "Pengembangan Perangkat Lunak Dan Gim",
    judul: "Pengembangan Perangkat Lunak dan Gim (PPLG)",
    warnaKartu: "#adbb63",
    warnaDetail: "#bcb658",
    formulir: "Pengembangan Perangkat Lunak dan Gim",
    pengantar: [
      "Bidang studi Pengembangan Perangkat Lunak dan Gim adalah program pendidikan yang dirancang untuk mempersiapkan siswa dengan pengetahuan dan keterampilan praktis dalam bidang pengembangan perangkat lunak dan pembuatan gim. Program ini bertujuan untuk menghasilkan lulusan yang siap bekerja di industri teknologi informasi dan hiburan digital, khususnya dalam pengembangan aplikasi perangkat lunak dan gim.",
    ],
    belajar: {
      urut: true,
      butir: [
        { t: "Dasar-dasar Pemrograman:", sub: ["Pengenalan bahasa pemrograman seperti Python, Java, C++, atau JavaScript.", "Konsep dasar pemrograman seperti variabel, tipe data, kontrol alur, dan fungsi."] },
        { t: "Pengembangan Perangkat Lunak:", sub: ["Prinsip-prinsip desain perangkat lunak.", "Pengembangan aplikasi berbasis desktop, web, dan mobile.", "Penggunaan framework dan alat bantu pengembangan perangkat lunak."] },
        { t: "Database dan Sistem Manajemen Basis Data:", sub: ["Konsep dasar basis data dan SQL.", "Perancangan dan implementasi basis data.", "Integrasi basis data dengan aplikasi perangkat lunak."] },
        { t: "Pemrograman Gim:", sub: ["Pengenalan pengembangan gim dan konsep dasar gim.", "Penggunaan mesin gim seperti Unity atau Unreal Engine.", "Pembuatan karakter, lingkungan, dan mekanik gim."] },
        { t: "Desain Antarmuka Pengguna (UI) dan Pengalaman Pengguna (UX):", sub: ["Prinsip-prinsip desain antarmuka pengguna.", "Teknik untuk meningkatkan pengalaman pengguna.", "Alat bantu desain UI/UX seperti Adobe XD atau Figma."] },
        { t: "Manajemen Proyek Perangkat Lunak:", sub: ["Teknik dan metodologi manajemen proyek seperti Agile dan Scrum.", "Alat bantu manajemen proyek seperti Jira atau Trello.", "Dokumentasi dan pemeliharaan perangkat lunak."] },
        { t: "Keamanan Perangkat Lunak:", sub: ["Konsep dasar keamanan perangkat lunak.", "Teknik untuk melindungi aplikasi dari ancaman keamanan.", "Pengujian keamanan perangkat lunak."] },
        { t: "Testing dan Debugging:", sub: ["Teknik dan alat untuk pengujian perangkat lunak.", "Metode debugging untuk menemukan dan memperbaiki bug.", "Pengujian otomatis dengan menggunakan alat bantu seperti Selenium."] },
      ],
    },
    prospek: {
      intro: "Lulusan SMK dengan bidang studi Pengembangan Perangkat Lunak dan Gim memiliki berbagai prospek karir, antara lain:",
      urut: true,
      butir: [
        { t: "Programmer/Developer:", sub: ["Mengembangkan aplikasi perangkat lunak untuk berbagai platform."] },
        { t: "Game Developer:", sub: ["Mengembangkan gim untuk berbagai platform seperti PC, konsol, dan mobile."] },
        { t: "Web Developer:", sub: ["Membuat dan mengelola situs web dan aplikasi web."] },
        { t: "Mobile App Developer:", sub: ["Mengembangkan aplikasi mobile untuk platform Android dan iOS."] },
        { t: "UI/UX Designer:", sub: ["Merancang antarmuka dan pengalaman pengguna untuk aplikasi dan gim."] },
        { t: "Quality Assurance (QA) Tester:", sub: ["Menguji perangkat lunak dan gim untuk memastikan kualitas dan fungsionalitas."] },
      ],
      penutup: "Dengan mempersiapkan diri dalam aspek-aspek ini, siswa di bidang studi Pengembangan Perangkat Lunak dan Gim dapat mengembangkan keterampilan yang diperlukan untuk berhasil di industri teknologi informasi dan hiburan digital.",
    },
  },
  {
    slug: "ph",
    kode: "PH",
    biaya: 1000000,
    logo: false,
    namaKartu: "Perhotelan",
    judul: "Perhotelan (PH)",
    warnaKartu: "#4a9a60",
    warnaDetail: "#4f9453",
    formulir: "Perhotelan",
    pengantar: [
      "Program Keahlian Perhotelan adalah program pendidikan yang dirancang untuk mencetak para profesional muda yang kompeten dan siap terjun ke dalam industri pariwisata dan perhotelan yang dinamis. Program ini membekali siswa dengan pengetahuan, keterampilan, dan sikap (attitude) yang dibutuhkan untuk memberikan pelayanan prima (excellent service) di berbagai sektor, mulai dari hotel bintang lima, restoran, hingga kapal pesiar.",
      "Fokus kami adalah menghasilkan lulusan yang tidak hanya memahami teori, tetapi juga andal dalam praktik, memiliki etika profesi yang kuat, serta mampu beradaptasi dengan tren industri global.",
    ],
    belajar: {
      intro: "Selama menempuh pendidikan di jurusan Perhotelan, siswa akan dibekali dengan berbagai kompetensi inti yang mencakup seluruh aspek operasional industri. Berikut adalah gambaran materi yang akan Anda pelajari:",
      urut: false,
      butir: [
        { t: "Front Office (Kantor Depan): Mempelajari alur kerja di garda terdepan hotel, termasuk proses reservasi, prosedur check-in dan check-out, penanganan telepon, serta keterampilan komunikasi dan melayani keluhan tamu secara profesional." },
        { t: "Housekeeping (Tata Graha): Mendalami standar kebersihan dan kerapian area hotel. Siswa akan belajar teknik membersihkan kamar tamu (room attendant), area publik (public area), serta manajemen laundry untuk memastikan kenyamanan maksimal bagi tamu." },
        { t: "Food & Beverage Service (Tata Hidang): Berfokus pada seni melayani makanan dan minuman. Materi mencakup pengetahuan menu, teknik penyajian, penataan meja (table setting), hingga keterampilan dasar sebagai waiter/waitress, barista, dan bartender." },
        { t: "Food & Beverage Production (Produksi Makanan & Minuman): Mempelajari dasar-dasar pengolahan makanan di dapur (kitchen), mulai dari pengenalan bahan, teknik memasak dasar, hingga penyajian hidangan sederhana (basic cookery) dan aneka kue (patisserie)." },
        { t: "Komunikasi Industri & Bahasa Asing: Mengasah kemampuan komunikasi yang efektif, baik dalam Bahasa Indonesia maupun Bahasa Inggris sebagai bahasa internasional utama di industri pariwisata." },
        { t: "Sanitasi, Higiene, dan Keselamatan Kerja: Memahami dan menerapkan standar kebersihan dan keselamatan kerja (K3) di lingkungan hotel untuk menjamin kesehatan tamu dan karyawan." },
        { t: "Kewirausahaan: Membekali siswa dengan jiwa wirausaha agar mampu menciptakan peluang bisnis mandiri di bidang perhotelan dan pariwisata, seperti membuka kafe, layanan katering, atau penginapan." },
      ],
    },
    prospek: {
      intro: "Lulusan Program Keahlian Perhotelan memiliki peluang karir yang sangat luas dan menjanjikan di berbagai bidang industri jasa. Beberapa prospek karir yang dapat Anda raih antara lain:",
      urut: false,
      butir: [
        { t: "Staf Hotel dan Akomodasi", sub: ["Resepsionis / Front Desk Agent", "Room Attendant / Staf Housekeeping", "Waiter / Waitress", "Barista / Bartender", "Asisten Koki (Commis Chef)", "Concierge / Bellboy"] },
        { t: "Restoran, Kafe, dan Jasa Katering, menjadi bagian dari tim operasional di berbagai jenis usaha kuliner." },
        { t: "Industri Pariwisata", sub: ["Staf di Kapal Pesiar (Cruise Ship)", "Staf di Agen Perjalanan (Travel Agent)", "Pemandu Wisata (Tour Guide)"] },
        { t: "Penyelenggara Acara (Event Organizer), membantu merencanakan dan melaksanakan berbagai acara seperti rapat, konferensi, dan pernikahan." },
        { t: "Wirausaha, membuka usaha sendiri di bidang kuliner, jasa laundry, homestay, atau kafe." },
      ],
      penutup: "Dengan membekali diri melalui berbagai kompetensi ini, siswa di program keahlian Perhotelan dapat membangun fondasi keterampilan dan sikap profesional yang kuat untuk berhasil dalam berbagai peran di industri perhotelan, pariwisata, dan jasa boga yang dinamis.",
    },
  },
  {
    slug: "pm",
    kode: "PM",
    biaya: 1250000,
    logo: true,
    namaKartu: "Pemasaran",
    judul: "Pemasaran (PM)",
    warnaKartu: "#9ea08a",
    warnaDetail: "#ad9783",
    pengantar: [
      "Bidang studi Pemasaran adalah program pendidikan yang fokus pada pengembangan keterampilan dalam bidang pemasaran dan penjualan. Program ini mencakup berbagai aspek pemasaran, mulai dari riset pasar, strategi pemasaran, hingga teknik penjualan dan pelayanan pelanggan, dengan tujuan menghasilkan lulusan yang siap bekerja di berbagai sektor industri.",
    ],
    belajar: {
      urut: true,
      butir: [
        { t: "Dasar-dasar Pemasaran:", sub: ["Prinsip-prinsip dasar pemasaran dan konsep-konsep utama seperti kebutuhan, keinginan, dan permintaan.", "Elemen-elemen pemasaran (4P: Produk, Harga, Tempat, Promosi)."] },
        { t: "Riset Pasar:", sub: ["Metode riset pasar untuk mengumpulkan dan menganalisis data.", "Teknik survei, wawancara, dan observasi untuk memahami perilaku konsumen."] },
        { t: "Strategi Pemasaran:", sub: ["Pengembangan strategi pemasaran yang efektif.", "Analisis SWOT (Strengths, Weaknesses, Opportunities, Threats) dan segmentasi pasar."] },
        { t: "Promosi dan Periklanan:", sub: ["Teknik promosi dan pembuatan kampanye periklanan.", "Penggunaan media cetak, media digital, dan media sosial untuk promosi."] },
        { t: "Penjualan dan Negosiasi:", sub: ["Teknik penjualan dan strategi untuk meningkatkan penjualan.", "Keterampilan negosiasi dan penanganan keberatan pelanggan."] },
        { t: "Pelayanan Pelanggan:", sub: ["Prinsip-prinsip pelayanan pelanggan yang baik.", "Teknik menangani keluhan dan meningkatkan kepuasan pelanggan."] },
        { t: "E-commerce dan Pemasaran Digital:", sub: ["Dasar-dasar e-commerce dan pemasaran digital.", "Penggunaan platform online untuk menjual produk dan layanan."] },
        { t: "Komunikasi Bisnis:", sub: ["Teknik komunikasi yang efektif dalam lingkungan bisnis.", "Penulisan laporan bisnis, email, dan korespondensi profesional."] },
      ],
    },
    prospek: {
      intro: "Lulusan SMK dengan bidang studi Pemasaran memiliki berbagai prospek karir, antara lain:",
      urut: true,
      butir: [
        { t: "Staf Pemasaran:", sub: ["Mengembangkan dan melaksanakan strategi pemasaran untuk perusahaan."] },
        { t: "Sales Representative:", sub: ["Menjual produk atau layanan perusahaan kepada pelanggan dan klien."] },
        { t: "Customer Service Representative:", sub: ["Menangani pertanyaan dan keluhan pelanggan serta memberikan dukungan."] },
        { t: "Market Research Analyst:", sub: ["Mengumpulkan dan menganalisis data untuk memahami pasar dan tren konsumen."] },
        { t: "Digital Marketing Specialist:", sub: ["Mengelola kampanye pemasaran digital dan media sosial."] },
        { t: "Event Coordinator:", sub: ["Merencanakan dan mengorganisir acara pemasaran dan promosi."] },
      ],
      penutup: "Dengan mempersiapkan diri dalam aspek-aspek ini, siswa di bidang studi Pemasaran dapat mengembangkan keterampilan yang diperlukan untuk berhasil di berbagai posisi dalam bidang pemasaran dan penjualan di berbagai sektor industri.",
    },
  },
];

export const cariJurusan = (slug: string) => JURUSAN_INFO.find((j) => j.slug === slug);

// Biaya tes seleksi (sama untuk semua jurusan). Dibayar di formulir pendaftaran. Ganti angka ini kalau biayanya berubah.
export const BIAYA_TES = 200000;

// Biaya jurusan terendah & tertinggi (untuk ditampilkan sebagai rentang)
export const BIAYA_MIN = Math.min(...JURUSAN_INFO.map((j) => j.biaya));
export const BIAYA_MAX = Math.max(...JURUSAN_INFO.map((j) => j.biaya));

// Cari biaya jurusan berdasarkan nama jurusan di formulir pendaftaran (tidak peka huruf besar/kecil)
export function biayaDariFormulir(nama: string | null | undefined): number | null {
  const n = String(nama ?? "").trim().toLowerCase();
  if (!n) return null;
  const j = JURUSAN_INFO.find((x) => x.formulir?.toLowerCase() === n || x.namaKartu.toLowerCase() === n);
  return j ? j.biaya : null;
}
