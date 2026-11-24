# Blog Magang Kristian

Bagian **Proyek** di beranda menampilkan tiga cuplikan dashboard QoS Monitoring yang bisa dipilih lewat tab, panah, tombol arah keyboard, atau geser di HP: ringkasan jaringan, status link, dan grafik riwayat. Gambar berasal dari dokumentasi 7–8 November 2026, bukan data langsung. Tautan di bawah cuplikan membuka gambar penuh. Aplikasi dashboard React yang asli berada di folder magang terpisah dan membutuhkan API Raspberry Pi; blog statis ini tidak memuat API tersebut.

Blog magang bilingual (Indonesia/Inggris) milik I Made Kristian Adinata, dibuat dengan HTML, CSS, JavaScript, dan server Node.js tanpa dependensi tambahan. Link L1–L5 antar ESP32 pada jaringan multi-hop menggunakan ESP-NOW. Gateway mengirim data ke Raspberry Pi melalui MQTT; data yang tersimpan di Raspberry Pi menjadi sumber dashboard QoS Monitoring. Dashboard menampilkan status kualitas setiap link sebagai hijau (Good), kuning (Fair), atau merah (Poor).

Halaman depan berisi ringkasan proyek untuk pembimbing dan kartu cerita 3D yang bisa digeser dengan jari, mouse, atau trackpad untuk menjelajahi **enam artikel tematik**. Setiap geser memindahkan satu kartu. Tombol nomor, panah, dan tombol arah keyboard juga memilih kartu secara langsung. Klik kartu samping untuk membawanya ke depan; klik kartu aktif untuk membaca artikelnya. Pada halaman artikel, kartu bab 3D bekerja dengan cara yang sama, dan kartu aktif mengikuti posisi bacaan. Di HP, daftar isi artikel dapat dibuka lewat tombol **Lompat ke bagian**. Efek gerak mengikuti pengaturan *reduced motion* perangkat. Artikel tersedia dalam bahasa Indonesia dan Inggris, dengan gaya cerita pribadi yang ditujukan terutama kepada dosen dan pembimbing magang. Build membuat halaman artikel tetap di `/stories/<slug>.html` dan `/en/stories/<slug>.html`, lengkap dengan isi awal, judul, ringkasan, foto preview, serta tautan ke catatan harian yang menjadi sumbernya. Tautan lama `/article.html?slug=...` diarahkan ke halaman baru oleh JavaScript.

Arsip harian berisi 82 kegiatan yang dapat dicari atau diurutkan dari paling awal maupun paling baru. Pencarian beranda juga menampilkan artikel tematik dan dokumentasi foto yang cocok; filter bulan berlaku pada ketiganya. Tiap catatan mempunyai halaman tetap di `/notes/N.html` dan `/en/notes/N.html`; tautan lama `/post.html?id=N` diarahkan ke halaman baru oleh JavaScript. Berdasarkan penjelasan penulis, seluruh entri dalam jurnal diperlakukan sebagai kegiatan yang telah dilaksanakan untuk blog yang dihimpun pada 31 Desember 2026. Tanggal catatan terakhir yang tersedia adalah 29 Desember 2026.

Di beranda, topologi asli dapat diperbesar dengan tombol +/− atau cubitan dua jari, lalu digeser untuk membaca bagian yang kecil. Peta juga dapat difokuskan dengan keyboard; +/− mengatur zoom dan tombol panah menggeser peta. Pengunjung dapat memilih link L1–L5 dan tujuh perangkat lewat tombol; di desktop, titik pada gambar juga bisa diklik. Panel menampilkan hubungan node, protokol ESP-NOW pada tiap link L1–L5, foto pendukung, dan tautan ke catatan harian terkait. Jalur Gateway–Raspberry Pi menggunakan MQTT dan data Raspberry Pi menjadi sumber dashboard. Gambar topologi asli tidak diubah. Satu foto ESP32 mewakili Gateway, repeater, dan sensor node karena hardwarenya sejenis. Garis yang bergerak sebentar saat dipilih hanya ilustrasi hubungan jaringan. Status link di panel berasal dari dokumentasi 8 November 2026: semua link tampak Good saat tangkapan layar dibuat; warna Fair dan Poor hanya menjelaskan kategori dashboard. Nilai numerik dan ambang klasifikasi belum ditampilkan karena data aslinya belum dimasukkan ke blog.

## Menjalankan di lokal

```bash
cd site
npm run build
npm start
```

Buka `http://localhost:4173`. Untuk mengubah port, gunakan `PORT=5000 npm start`. Setelah mengubah konten atau kode, jalankan `npm run build` lagi dan segarkan browser. Server membaca hasil build dari folder `dist/`.

### Membuka dari HP

Pastikan komputer dan HP tersambung ke Wi-Fi yang sama. Di Terminal komputer, jalankan:

```bash
cd /Users/imadekristianadinata/Documents/MAGANG/blog/site
npm run lan
```

Terminal akan mencetak alamat `HP (Wi-Fi yang sama): http://...:4173`. Ketik alamat tersebut di Safari atau Chrome pada HP, termasuk `http://` dan nomor port `:4173`. Biarkan Terminal tetap terbuka selama blog diakses. Jika macOS meminta izin koneksi masuk untuk Node.js, pilih **Allow**. Alamat IP dapat berubah setelah berpindah Wi-Fi; gunakan alamat yang dicetak saat server dijalankan.

## Menyiapkan tautan Vercel

Proyek ini sudah memiliki `vercel.json` untuk menjalankan `npm run build` dan menerbitkan hasil dari `site/dist/`. Jika menghubungkan repositori, set **Root Directory** ke `site`. Jika menjalankan Vercel CLI dari komputer, jalankan dari folder `site`. Vercel menerbitkan berkas statis; server lokal di `scripts/server.mjs` tidak diperlukan di hosting. Periksa foto, poster, dan isi akhir sebelum membuat deployment publik.

Untuk menghasilkan URL dan gambar Open Graph yang absolut pada beranda, artikel, dan catatan harian, build membaca `SITE_ORIGIN` (contoh: `https://nama-blog.vercel.app`). Jika tidak diisi, build memakai `VERCEL_URL` atau `VERCEL_PROJECT_PRODUCTION_URL` bila tersedia dari Vercel. Build lokal tetap berjalan tanpa variabel tersebut; metadata gambar memakai jalur lokal. Belum ada deployment yang dibuat dari perubahan ini.

## Menambah atau memperbarui catatan harian

1. Tambahkan objek baru di `data/entries.json` dengan `id` unik, tanggal `YYYY-MM-DD`, `title_id`, dan `body_id`.
2. Tambahkan terjemahan isi bahasa Inggris pada baris yang sama urutannya di `data/entries-en.txt`.
3. Tambahkan judul blog pada baris yang sama urutannya di `data/headlines.txt` dengan format `Judul Indonesia|English headline`.
4. Jika `title_id` adalah kategori baru selain `MAGANG DAY N`, tambahkan terjemahannya ke `titleMap` dalam `scripts/build.mjs`.
5. Jalankan `npm run build`.

Build akan berhenti jika jumlah entri, terjemahan, dan judul blog berbeda. Saat ini ada 82 entri: 78 entri awal dari sumber Excel, satu catatan tambahan untuk persiapan open house pada 15 November, dan tiga catatan piket Selasa pada 15, 22, dan 29 Desember. Semuanya tampil di arsip. Sumber Excel tersimpan di `../source/`.

## Menambah artikel tematik

Tambahkan objek bilingual di `data/articles.json`: `slug`, `cover_media_id` yang merujuk dokumentasi di `data/media.json`, `date`, `entry_ids` yang merujuk catatan berstatus `logged`, kategori, judul, ringkasan, pembuka, serta bagian-bagian artikel dalam ID dan EN. Build akan memeriksa foto sampul, slug unik, isi kedua bahasa, dan status catatan sumber. Artikel tematik baru tidak dibuat otomatis dari entri harian agar ceritanya tetap bisa ditulis dan diperiksa dengan sengaja.

## Menambah dokumentasi foto

Galeri berisi foto kegiatan, perangkat, hasil pengujian, tangkapan layar dashboard, poster acara, dan gambar topologi asli dari penulis. Foto juga dilampirkan ke catatan harian terkait; foto pembukaan Living Lab pada 18 Agustus ditampilkan sebagai sorotan khusus di galeri. Foto yang dipakai sebagai ilustrasi catatan lain diberi keterangan tanggal pengambilan yang sebenarnya. Foto kunjungan selada dan foto bersama diberi lokasi Tembuku, Kintamani sesuai keterangan penulis. Tangkapan layar dashboard ditampilkan pada catatan finalisasi sebagai ilustrasi hasil akhir dan dipotong secara visual agar bilah Mac dan Chrome tidak terlihat; berkas sumber aslinya tetap tersimpan. Gambar topologi, tabel status QoS, dan QoS History dari 8 November 2026 juga dipasang sebagai ilustrasi pada catatan harian yang membahas masing-masing topik. Tabel pada gambar status menampilkan seluruh link sebagai Good saat tangkapan layar dibuat.

Poster di situs memakai versi tanpa nomor WhatsApp. Berkas asli disimpan di `../assets/poster-open-house-20-november-2026.png`, di luar folder `site` yang akan diterbitkan ke Vercel. Menurut penulis, poster dibuat pada 16–20 Oktober, direvisi pada 4 November, diterbitkan pada 5 November, dan dipakai untuk seminar 20 November. Foto versi akhir dilampirkan ke catatan pada tanggal-tanggal tersebut sebagai ilustrasi proses, tanpa menggandakannya di galeri. QR pada poster versi situs hanya dokumentasi visual dan tidak dipakai sebagai tautan pendaftaran.

1. Simpan foto asli di `../assets/` sebagai arsip. Simpan salinan JPG, PNG, atau SVG yang siap ditampilkan di `public/assets/photos/`.
2. Tambahkan objek bilingual di `data/media.json` dengan `id`, `file`, `topic`, `title_id`, `title_en`, `caption_id`, dan `caption_en`. Isi `date` jika tanggalnya pasti.
3. Isi `article` dengan slug artikel jika foto mendukung cerita tersebut. Isi `entry_id` dengan satu nomor catatan harian, atau `entry_ids` dengan beberapa nomor jika satu foto mendukung beberapa hari. Jika tanggal foto berbeda dari tanggal catatan, isi `relation` dengan `illustrative` dan sebutkan tanggal asli di keterangan. Build akan memeriksa kecocokan tanggal atau penanda ilustrasi tersebut.
4. Jika perlu, isi `badge_id` dan `badge_en` untuk label khusus di galeri, misalnya hasil akhir dashboard.
5. Jalankan `npm run thumbs` di macOS untuk membuat thumbnail JPEG 400 dan 800 px dari salinan foto, lalu jalankan `npm run build` dan segarkan browser. Build memeriksa serta menerbitkan hanya foto dan thumbnail yang dirujuk di `data/media.json`; berkas asli lain di folder sumber tidak ikut ke `dist/`. Simpan thumbnail yang dihasilkan bersama kode situs agar build Vercel dapat memakai berkas tersebut tanpa menjalankan `sips`.

Logo Living Lab dan foto profil asli tersimpan di `public/assets/`. Build hanya menerbitkan versi foto profil yang sesuai untuk potret dan avatar, serta favicon kecil dari logo. Diagram topologi yang benar ada di `../assets/dokumentasi-teknis/topologi-multi-hop-benar.png` dan salinannya dipakai di blog.

Kartu cerita, galeri, dan foto di dalam artikel memakai ukuran thumbnail yang disesuaikan dengan layar melalui `srcset`; arsip dan foto pendukung kecil memakai versi 400 px. Galeri mengurutkan dokumentasi terbaru lebih dahulu, menampilkan dua belas foto pertama, lalu memuat sembilan lagi ketika tombol ditekan. Berkas foto berukuran penuh tetap dapat dibuka melalui dialog galeri atau tautan dokumentasi.

Tambahan November: foto open house 6 November dilampirkan pada catatan #53 bersama keterangan kegiatannya. Empat foto area Living Lab bertanggal 10 November tampil di galeri dan artikel kehidupan Living Lab sebagai foto lingkungan; foto PoE injector mendokumentasikan perbaikan Wi-Fi pada catatan #55. Salinan web diperkecil dan metadata lokasi dihapus; foto asli yang dimasukkan penulis tetap tersimpan di folder sumber. Foto pemeriksaan hardware dikeluarkan dari situs sesuai pilihan penulis. Sebagai gantinya, foto pengujian jaringan multi-hop 18 September menjadi ilustrasi catatan percobaan 8 September dan dokumentasi catatan 18 September. Tanggal foto ESP32 dalam boks, kunjungan selada, dan foto bersama Tembuku juga dicantumkan agar galeri tetap kronologis.

Pembaruan 24 November: catatan #58 memuat kegiatan mendampingi open house Semestawan pada 13 November. Catatan #59–#64 menceritakan persiapan open house milik Kristian pada 15–19 November dan pelaksanaannya pada 20 November. Kedua dokumentasi baru tampil di galeri dan catatan terkait. Seluruh catatan yang jatuh pada hari Selasa juga memuat rutinitas piket: membuat konten, mengecek suhu, TDS, dan pH, lalu mengisi checklist SOP.
