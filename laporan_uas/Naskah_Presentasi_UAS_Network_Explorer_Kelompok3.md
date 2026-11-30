# Naskah Presentasi Proyek UAS: Network Explorer (Kelompok 3)

**Mata Kuliah:** Teknologi Informasi dan Komunikasi dalam Pendidikan  
**Dosen Pengampu:** Reni Rahmadani, S.Kom., M.Kom. dan Prof. Dr. Sahat Siagian, M.Pd.  
**Prodi:** Pendidikan Teknologi Informatika dan Komputer (PTIK), FT Universitas Negeri Medan  
**Estimasi Total Durasi:** 10 sampai 12 menit (sekitar 2,5 sampai 3 menit per anggota)

---

## Ringkasan Pembagian Slide (4 Anggota)

| Urutan | Penyaji | NIM | Slide | Fokus Materi | Estimasi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Malvin Andrew Depari** | 5253151010 | Slide 1 sampai 4 | Pembukaan, Latar Belakang UTS ke UAS, Landasan & Arsitektur, 8 Learning Data | ~3 menit |
| 2 | **Citra Olivia Lestari** | 5253151011 | Slide 5 sampai 7 | Alur Navigasi 5 Tahap, Materi Interaktif, Praktik Kabel, Meja Kerja Sandbox | ~2,5 menit |
| 3 | **Abdi Raihan Wibowo** | 5253151026 | Slide 8 sampai 11 | Dashboard Learning Analytics 4 Tingkat, Asisten AI, RBAC & Dashboard Guru, Leaderboard Privasi | ~3 menit |
| 4 | **Pniel Jhonspandi Nababan** | 5253151013 | Slide 12 sampai 15 | Evaluasi Bertingkat & Sertifikat Proses, Hasil Pengujian 100%, TPACK/SAMR, Kesimpulan & Penutup | ~3 menit |

---

## Bagian 1: Malvin Andrew Depari (Slide 1 sampai 4)

### Slide 1: Sampul & Perkenalan
> Selamat pagi/siang Bapak dan Ibu dosen pengampu, Ibu Reni Rahmadani dan Bapak Prof. Sahat Siagian, serta teman-teman sekalian. Kami dari Kelompok 3 akan mempresentasikan pengembangan lanjutan proyek UAS kami, yaitu **Network Explorer: Misi Topologi**.
>
> Perkenalkan anggota kelompok kami: saya sendiri **Malvin Andrew Depari**, bersama rekan saya **Citra Olivia Lestari**, **Abdi Raihan Wibowo**, dan **Pniel Jhonspandi Nababan**. Pada versi UAS ini, kami mengembangkan purwarupa UTS menjadi media pembelajaran interaktif Topologi Jaringan SMA Kelas XI yang terintegrasi dengan Learning Analytics, Generative AI yang bertanggung jawab, kontrol akses peran, serta Leaderboard yang menjaga privasi.

### Slide 2: Latar Belakang & Transformasi UTS ke UAS
> Di kelas Informatika SMA Kelas XI, materi Topologi Bus, Ring, dan Star sering kali masih diajarkan lewat gambar statis. Akibatnya, siswa sulit membayangkan aliran paket data dan dampak *single point of failure* saat kabel putus.
>
> Pada purwarupa UTS sebelumnya, kami memang sudah punya materi, praktik kabel, Sandbox, dan kuis. Namun masih ada lima keterbatasan: belum ada perekaman jejak belajar terstruktur, belum ada latihan adaptif, belum ada pendampingan AI yang kritis, urutan belajar dan hak akses guru dengan siswa masih bercampur, serta belum ada papan peringkat yang aman privasinya.
>
> Maka di tahap UAS ini, selaras dengan materi Pertemuan 12 dan 13, kami membawa lima peningkatan utama: perekaman 8 Learning Data relevan, Dashboard Learning Analytics 4 tingkat, Asisten Belajar AI yang bertanggung jawab, alur belajar 5 tahap plus RBAC khusus guru, dan Leaderboard berorientasi privasi.

### Slide 3: Landasan Konseptual & Arsitektur Sistem
> Secara teoretis, perancangan kami berpijak pada tiga hal. Pertama, teori multimedia Mayer tahun 2021 tentang keseimbangan saluran visual, auditorial, dan simulasi aktif. Kedua, kerangka TPACK dan model SAMR hingga tingkat *Redefinition*. Ketiga, lima pilar etika data serta prinsip *Human-AI Collaboration*, jadi AI diposisikan sebagai mitra berpikir, bukan pengganti siswa.
>
> Untuk sisi teknisnya, aplikasi ini dibangun dengan Next.js 16.3.8, React 19.2.8, TypeScript mode *strict*, dan Tailwind CSS v4. Interaksi *drag-and-drop* memakai pustaka `@dnd-kit`, sedangkan lima grafiknya memakai SVG *native*. Di bagian *backend*, kami pakai Firebase Authentication dan Cloud Firestore lengkap dengan aturan keamanan, ditambah Mode Demo Luring berbasis `localStorage` supaya tetap lancar saat diuji di kelas. Aplikasi juga sudah *live* di `network-explorer-xi.vercel.app`.

### Slide 4: Delapan Data Pembelajaran Relevan
> Syarat tugas UAS meminta minimal lima data pembelajaran yang relevan. Kami menetapkan delapan jenis *Learning Data* dan menghindari *vanity metrics* seperti sekadar jumlah klik acak.
>
> Kedelapan data ini mencakup frekuensi login dan sesi, akses materi beserta *Time on Task*, akurasi praktik kabel termasuk jumlah sambungan yang ditolak, eksperimen uji ping dan cabut kabel di Sandbox, riwayat asesmen untuk menghitung kenaikan skor Pre ke Post, refleksi tertulis siswa, jejak literasi AI mulai dari prompt TCCO sampai transparansi 5W+C, serta jejak progres 10 tahap dan XP autentik. Semuanya terekam otomatis lewat `analytics-store.ts` dan `progress-store.ts`.
>
> Selanjutnya, bagaimana alur belajar dan fitur praktiknya dipakai oleh siswa akan dijelaskan oleh rekan saya, **Citra**.

---

## Bagian 2: Citra Olivia Lestari (Slide 5 sampai 7)

### Slide 5: Alur Navigasi Belajar Terarah 5 Tahap
> Terima kasih Malvin. Agar siswa tidak bingung harus mulai dari mana saat membuka aplikasi, kami menata halaman Peta Misi di rute `/misi` menjadi lima tahap berurutan yang dipandu otomatis oleh modul `learning-path.ts` dan komponen `journey-stepper.tsx`.
>
> Tahap pertama adalah Pre-Test Diagnostik untuk melihat kemampuan awal. Tahap kedua, siswa mempelajari tiga bab materi topologi secara berurutan dari Bus, Ring, sampai Star. Tahap ketiga, praktik pemasangan kabel. Tahap keempat, simulasi di meja kerja Sandbox. Lalu tahap kelima, mengerjakan Kuis Akhir, latihan adaptif jika masih ada konsep lemah, dan mencetak Sertifikat Digital. Di halaman ini juga langsung muncul rekomendasi langkah berikutnya dari hasil analitik.

### Slide 6: Materi Interaktif & Praktik Pemasangan Kabel
> Setiap bab topologi di halaman materi menyediakan tiga tab multimedia: Diagram Animasi, Narasi Audio menggunakan Web Speech API, dan Video Ringkasan. Sebelum membuka kunci jawaban, siswa diarahkan mengisi kotak Cek Pemahaman dengan bahasanya sendiri. Catatan ini kami simpan sebagai bukti proses belajar.
>
> Setelah materi selesai, siswa masuk ke lembar praktik pemasangan kabel. Di sini siswa menyeret kabel ke perangkat tujuan memakai *drag-and-drop*, dan kami sediakan juga alternatif kontrol *keyboard*. Setiap topologi punya validasi aturan fisik sendiri, misalnya urutan cincin pada Ring atau sambungan ke Switch pada Star. Jumlah sambungan benar, yang ditolak, dan durasi terbaiknya langsung tercatat otomatis untuk mendeteksi miskonsepsi.

### Slide 7: Meja Kerja Sandbox Interaktif
> Di tahap keempat, kami meningkatkan halaman Sandbox menjadi meja kerja eksperimen. Siswa tidak hanya melihat gambar, tetapi bisa mencabut satu atau beberapa kabel ke Baki Kabel Lepas, menggeser perangkat, lalu memasangnya kembali ke port tujuan.
>
> Setelah itu, siswa bisa mengirim paket ping antar-PC dan memantau log jaringannya secara langsung. Dari eksperimen ini, siswa membuktikan sendiri perbedaan ketahanan Topologi Bus, Ring, dan Star saat terjadi putus kabel atau ketika perangkat pusat dimatikan, tanpa perlu perangkat keras lab fisik tambahan.
>
> Berikutnya, mengenai pengolahan data pada Dashboard Analitik, Asisten AI, Dashboard Guru, dan Leaderboard akan dipaparkan oleh **Abdi**.

---

## Bagian 3: Abdi Raihan Wibowo (Slide 8 sampai 11)

### Slide 8: Dashboard Learning Analytics 4 Tingkat
> Terima kasih Citra. Seluruh delapan data belajar tadi kami olah di halaman `/analitik` mengikuti alur Data, Informasi, Interpretasi, sampai Keputusan dalam empat tingkatan analitik dengan lima grafik SVG *native*.
>
> Pertama, *Descriptive Analytics*: kami sengaja memisahkan grafik donat *Progress* penyelesaian dan *Mastery* atau penguasaan konsep, karena selesai membuka semua halaman belum tentu paham materinya. Ada juga grafik garis tren nilai dari Pre-Test ke Post-Test. Kedua, *Diagnostic Analytics* lewat grafik batang akurasi per konsep dan tabel 10 butir soal yang langsung menyorot soal tersulit.
>
> Ketiga, *Predictive Analytics* yang etis: sistem memberi peringatan dini tanpa memberi label negatif ke siswa, karena keputusan akhir tetap bergantung pada konteks dan pertimbangan guru. Keempat, *Prescriptive Analytics* yang memberi tombol tindak lanjut langsung ke modul, Sandbox, atau Latihan Adaptif. Untuk akun siswa, tampilannya khusus data pribadi dilengkapi kontrol privasi seperti jeda pencatatan, ekspor JSON, dan hapus jejak.

### Slide 9: Asisten Belajar AI yang Bertanggung Jawab
> Pada rute `/asisten`, kami menerapkan prinsip Generative AI bertanggung jawab dari Pertemuan 12. Sebelum boleh bertanya ke AI, siswa wajib mengisi Langkah 0, yaitu menuliskan pemikiran atau dugaan awalnya dulu supaya tidak langsung bergantung pada AI. Tersedia tujuh peran bimbingan untuk siswa yang otomatis terhubung ke topik terlemahnya.
>
> Di sini siswa dilatih menyusun prompt dengan kerangka TCCO (Task, Context, Constraint, Output) beserta tombol *Iterative Prompting*. Setiap jawaban AI dilengkapi daftar cek lima langkah *Ask AI, Then Think*, kotak simpulan mandiri, Lab Deteksi Halusinasi berisi tiga skenario fakta atau sitasi palsu, serta generator transparansi 5W+C yang masuk ke Rapor Proses. Khusus saat login sebagai guru, halaman ini otomatis masuk ke Mode Draft Guru untuk menyusun draf studi kasus dan rubrik awal.

### Slide 10: RBAC & Dashboard Pemantauan Khusus Guru
> Sesuai kebutuhan pemisahan peran, kami menerapkan *Role-Based Access Control* baik di antarmuka melalui komponen `RequireRole` maupun di server lewat `firestore.rules`. Jika siswa mencoba membuka `/guru`, aksesnya langsung diblokir dan diarahkan kembali ke Peta Misi.
>
> Sebaliknya, saat guru login, ruang kerja utamanya langsung mengarah ke Dashboard Pemantauan Murid di `/guru`, tanpa tercampur menu pengerjaan tugas siswa. Guru bisa melihat KPI kelas, menyaring status murid yang sudah tuntas, sedang mengerjakan, atau belum mulai, mengecek rincian 10 tahap tiap murid, menulis Catatan Evaluasi Guru per murid, mengekspor data ke CSV, dan mencetak Rapor Rekap Kelas PDF. Untuk mencegah penyalahgunaan peran, pendaftaran akun guru juga dilindungi kode khusus `GURU-UNIMED-2026`.

### Slide 11: Leaderboard Berorientasi Privasi & Anti-Farming
> Terakhir di bagian fitur, kami membuat Leaderboard Siswa di `/leaderboard` untuk memotivasi belajar secara sehat dengan tiga aturan ketat.
>
> Pertama, isolasi privasi dan Mode Anonim: di Firestore, ringkasan peringkat disimpan terpisah pada koleksi `leaderboard/{uid}` sehingga email, refleksi tertulis, dan daftar salah kuis di koleksi `users/{uid}` tidak pernah bocor ke siswa lain. Siswa juga bebas mengaktifkan Mode Anonim kapan saja agar namanya tampil sebagai `Peserta #XXXX`. Kedua, akun guru otomatis dikecualikan dari papan kompetisi. Ketiga, anti-farming: XP hanya berasal dari ketuntasan misi dan rekor kuis baru, dengan aturan *tie-breaker* berurutan dari total XP, skor kuis terbaik, jumlah tahap selesai, lalu alfabetis.
>
> Untuk pembahasan evaluasi, sertifikat, hasil pengujian sistem, hingga kesimpulan akan dilanjutkan oleh **Pniel**.

---

## Bagian 4: Pniel Jhonspandi Nababan (Slide 12 sampai 15)

### Slide 12: Evaluasi Bertingkat, Latihan Adaptif & Sertifikat Proses
> Terima kasih Abdi. Di halaman `/kuis`, evaluasi dibagi menjadi tiga mode yang saling terhubung dengan analitik: Pre-Test Diagnostik di awal, Kuis Akhir berupa 10 soal studi kasus terapan dengan pembahasan instan dan syarat tuntas minimal 80 persen, serta Latihan Adaptif yang menyusun otomatis 3 soal khusus pada konsep terlemah siswa.
>
> Untuk halaman `/cetak`, kami menerapkan asesmen berbasis proses. Sertifikat Kompetensi Digital ber-ID verifikasi unik format `NE-XI-2026-XXXXXX` baru terbuka apabila siswa memenuhi lima syarat utuh: menuntaskan 3 bab materi, 3 praktik kabel, 3 simulasi Sandbox, nilai kuis minimal 80 persen, serta minimal satu bukti proses berupa refleksi Cek Pemahaman atau verifikasi kritis di Studio AI. Di halaman yang sama tersedia Rapor Proses lengkap dengan pernyataan transparansi 5W+C dalam tampilan cetak kertas putih hemat tinta.

### Slide 13: Hasil Pengujian Otomatis 100% & Ketercapaian TPACK/SAMR
> Sebelum dipresentasikan hari ini, seluruh kode dan antarmuka sudah kami uji otomatis secara berlapis dengan hasil lulus 100 persen. Analisis statis ESLint menghasilkan 0 error dan 0 warning, TypeScript Compiler menghasilkan 0 galat tipe data, 59 dari 59 pengujian unit Vitest di 9 berkas lulus penuh, build produksi Next.js terbangun bersih dengan 29 rute, dan 14 dari 14 skenario pengujian end-to-end Playwright di Chromium berjalan valid. Pengujian Playwright ini juga membuktikan langsung bahwa siswa diblokir dari `/guru` dan email teman sekelas tidak bocor di `/leaderboard`, didukung `firestore.rules` yang sudah aktif di proyek `misi-topologi`.
>
> Dari sisi evaluasi kerangka pembelajaran, aplikasi ini memadukan seluruh ranah TPACK secara seimbang dan mencapai tingkat tertinggi SAMR, yaitu *Redefinition*, karena menghadirkan latihan adaptif personal dari jejak data, uji cabut kabel langsung, audit halusinasi AI, serta pemantauan kelas berbasis bukti proses.

### Slide 14: Kesimpulan, Saran & Pembagian Tugas Kelompok 3
> Sebagai kesimpulan, kelima rumusan masalah telah terjawab tuntas: 8 Learning Data bermakna, Dashboard Learning Analytics 4 tingkat yang etis, Asisten AI yang kritis dan transparan, pemisahan ruang kerja siswa dan guru melalui alur 5 tahap serta RBAC, hingga Leaderboard yang aman privasinya, dengan tingkat kelulusan uji otomatis 100 persen.
>
> Untuk saran, bagi pendidik dan sekolah, fitur Pre-Test, Dashboard Guru, dan Rapor Proses PDF dapat dipakai untuk menilai siswa secara menyeluruh serta mendiskusikan soal tersulit tanpa melabeli siswa secara negatif. Untuk pengembangan selanjutnya, materi dapat diperluas ke Topologi Mesh, Hybrid, dan IP Subnetting, ditambah fitur manajemen multi-kelas dan uji coba skala luas di SMA mitra.
>
> Di sisi kanan slide juga tercantum pembagian kontribusi keempat anggota Kelompok 3 beserta pernyataan transparansi penggunaan AI sesuai kaidah 5W+C, di mana seluruh desain pedagogis, validasi materi, pengujian, dan tanggung jawab penuh karya ditetapkan oleh kami berempat.

### Slide 15: Penutup & Kesiapan Demonstrasi
> Demikian pemaparan proyek UAS Network Explorer dari Kelompok 3. Apabila Bapak dan Ibu dosen atau teman-teman ingin mengajukan pertanyaan maupun melihat demonstrasi langsung aplikasi di `network-explorer-xi.vercel.app` menggunakan akun demo siswa maupun akun demo guru, kami siap mendemonstrasikannya sekarang.
>
> Terima kasih atas perhatiannya.

---

## Catatan Cepat Persiapan Demo & Tanya Jawab (Di Luar Naskah Bacaan)

- **URL Aplikasi Produksi:** `https://network-explorer-xi.vercel.app/`
- **Akun Demo Siswa:** `navigator@example.com` / `password123`
- **Akun Demo Guru:** `guru@example.com` / `guru12345`
- **Kode Daftar Guru:** `GURU-UNIMED-2026`
- **Tips Transisi Demo (jika diminta dosen):**
  1. Login dulu sebagai **Siswa** (`navigator@example.com`) untuk menunjukkan Peta Misi 5 tahap, Sandbox cabut kabel, Dashboard Analitik 4 tingkat, Asisten AI (Langkah 0 + TCCO + Lab Halusinasi), Leaderboard (coba *toggle* Mode Anonim), dan Sertifikat.
  2. Lalu *logout* dan login sebagai **Guru** (`guru@example.com`) untuk memperlihatkan langsung Dashboard Pemantauan Murid (`/guru`), catatan evaluasi guru, Analitik Kelas, dan ekspor CSV/PDF.
