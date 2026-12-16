# Animal Strike v5.17

Rilis 16 Desember 2026 ini memakai versi AudioTest yang sudah diuji pemain. Kedua paket berisi panduan ini. Pilih salah satu paket.

| Paket | Penggunaan |
| --- | --- |
| AnimalStrike-v5.17-Update.zip | **Disarankan untuk proyek yang sudah berjalan.** Ekstrak ke salinan folder proyek yang berisi AnimalStrike.html dan package.json. Gabungkan isi folder Assets dan tests. Pertahankan file lain di folder tersebut. |
| AnimalStrike-v5.17-Full.zip | Ekstrak ke folder kosong untuk mencoba versi lengkap dari berkas yang tersedia. Paket mencakup kode server, aset, editor, modul AI, Three.js dan pengujian. |

Update mengganti halaman utama, modul pemuatan model, server, berkas npm, changelog dan enam GLB. Paket ini menambahkan dua pengujian lokal serta panduan. Update mempertahankan cloud.js, konfigurasi model, daftar map, editor dan kode AI. Jika proyek Anda sudah mengalami perubahan lain sejak berkas dikirim, bandingkan perubahan sebelum menggabungkannya. Pertahankan model asli bila Anda menginginkan tekstur beresolusi penuh.

## Cara mencoba dan merilis

1. Simpan cadangan proyek atau buat commit untuk versi yang sekarang. Gunakan salinan proyek untuk pengujian. Pertahankan konfigurasi lokal dan variabel lingkungan Render yang sudah ada. Rilis ini tidak membutuhkan migrasi Supabase, kunci baru atau dependensi tambahan.
2. Buka terminal di folder yang berisi package.json. Gunakan Node.js 18 atau lebih baru. Jalankan perintah berikut secara berurutan.

   ```sh
   npm ci
   npm test
   npm start
   ```

3. Buka [game lokal](http://localhost:8080/) dan [status server](http://localhost:8080/health). Sesuaikan alamat bila PORT berbeda. Gunakan server Node untuk mengakses game. Paket tidak menyertakan node_modules, file .env atau salinan database.
4. Coba satu pertandingan dengan bot, lalu buat room dengan dua perangkat. Pastikan kedua perangkat menampilkan v5.17. Uji suara sendiri dan pemain lain, termasuk setelah berpindah tab. Periksa tekstur pada jarak dekat serta perubahan skala gambar dengan F8.
5. Setelah uji lokal, gunakan alur deploy Render yang sudah dipakai. Contoh perintah build adalah `npm ci` dan perintah start adalah `npm start`. Pertahankan pengaturan Supabase di Render. Unggah hanya kode dan aset proyek, serta hindari menyertakan .env atau node_modules. Jadwalkan restart setelah pertandingan berakhir karena room aktif berjalan di memori server.
6. Periksa /health setelah deploy. Minta semua pemain melakukan refresh agar versi host dan klien sama. Di Windows, gunakan Ctrl+F5 bila versi lama masih terlihat. Coba login serta penyimpanan progres dengan akun uji sesuai konfigurasi Anda.

Untuk kembali ke versi sebelumnya, pulihkan satu commit atau salinan proyek lengkap beserta model semula, lalu deploy ulang dan refresh semua klien.

### Catatan map

Daftar map awal menyebut arena01.glb. Berkas tambahan itu tidak ada pada unggahan. Paket Full mengosongkan daftar map tambahan dan tetap memuat 11 map bawaan, termasuk Feedworks dan Oceanliner. Paket Update membiarkan Assets/Maps/maps.json milik Anda tetap utuh. Jika Anda memang menggunakan Arena 01, pertahankan GLB beserta entri aslinya. Bila entri tersebut hanya contoh dan berkasnya tidak ada, hapus hanya entri tersebut agar browser tidak meminta aset yang hilang.

## Pengaturan dan diagnosis

- Buka **Settings → Graphics & FPS**. Auto Performance aktif secara default. Target awal 60 FPS, dengan pilihan 30, 45, 60, 90 dan 120 FPS. Max FPS membatasi target. Untuk perangkat yang sering kewalahan, coba target 45 atau 30. Matikan Auto Performance untuk selalu memakai pengaturan manual.
- Saat FPS rendah berkelanjutan, game menurunkan efek dan skala gambar sampai empat tingkat. Skala turun 10% dari pilihan awal per tingkat dengan batas bawah 50%. Kualitas naik perlahan setelah FPS stabil. Pilihan manual tetap tersimpan. Simulasi tetap memakai langkah 60 Hz.
- Penghitung FPS memakai waktu nyata antarframe, termasuk ketika terjadi jeda panjang. Peralihan tab mereset pengukuran agar jeda di latar belakang tidak langsung menurunkan kualitas grafis.
- Tekan **F8** untuk melihat FPS, skala gambar, tingkat otomatis L0 sampai L4, waktu frame, antrean model dan status audio. L0 berarti kualitas sesuai pilihan pemain. Tekan **Shift+F8** untuk menyimpan AnimalStrike-v5.17-diagnostics.json secara lokal. Laporan mencatat permintaan audio. Dengarkan langsung untuk memastikan suara keluar.
- Untuk membandingkan hasil, gunakan perangkat, map, jumlah bot dan durasi yang sama. Bandingkan sesi dengan Auto Performance mati dan aktif. Perhatikan p95 waktu antarframe, jumlah jeda, dan skala render. Nilai p95 menunjukkan batas waktu yang mencakup 95% interval frame dalam sampel. Target FPS bergantung pada perangkat dan beban pertandingan.

## Perubahan dan hasil uji

- Enam GLB berukuran total 136,98 MB pada sumber dan 30,81 MB pada rilis ini. Penghematan 77,5% dihitung dari ukuran berkas. Data geometri tetap sama. Sebagian tekstur diperkecil atau dikompresi sehingga detail halus dapat berkurang.
- Three.js memuat model saat diperlukan, satu per satu, dengan prioritas untuk tampilan pemain sendiri. Selama menunggu, game memakai visual bawaan. Efek singkat memakai ulang objek. Server dapat menggunakan kembali hasil kompresi gzip untuk berkas kode yang sering diminta.
- **npm test** memeriksa AI, input singkat, penjadwalan audio simulasi, pengukuran FPS, perubahan kualitas dan penggunaan ulang objek. Pengujian awal pertandingan mencakup 65 kombinasi map dan mode dengan tampilan simulasi.
- Pemeriksaan lokal tambahan mencakup pemuatan enam GLB dan 46 tekstur, perbandingan data geometri, rute HTTP, dua klien WebSocket, pertukaran pesan dan perpindahan host di room. Berkas uji tidak mengakses Supabase produksi.
- Pengukuran GPU, ketajaman gambar dan keluaran speaker di browser perangkat asli masih perlu diverifikasi. Rilis ini belum di-deploy ke Render dan belum diuji dengan database produksi.
