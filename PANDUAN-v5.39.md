# AnimalStrike v5.39

Pembaruan kumulatif v5.34–v5.39 untuk proyek v5.33 · 21 Desember 2026

## Memasang pembaruan

1. Simpan commit v5.33 Anda. Jika Anda juga mengedit file dalam paket ini, gabungkan perubahan lokal terlebih dahulu.
2. Ekstrak ZIP ke folder utama yang berisi `AnimalStrike.html` dan `server.js`. Gabungkan isi `src` dan `tests` dengan folder lama. Pertahankan file lain, termasuk aset, vendor, konfigurasi, dan `cloud.js`.
3. Pastikan file baru `src/render/culling539.js` dan `tests/update539.mjs` ikut masuk ke Git. Untuk pengujian lokal lengkap gunakan Node.js 22 atau lebih baru, jalankan `npm test`, kemudian `npm start` dan buka [game lokal](http://localhost:8080/).
4. Deploy seluruh perubahan dalam satu commit ke Render saat room kosong. Restart server memutus pertandingan aktif. Setelah deploy, semua pemain perlu menekan **Ctrl+F5** dan memeriksa versi **5.39** di lobi.
5. Skema Supabase, dependensi, aset, dan pengaturan Render tetap sama. Jika perlu memulihkan versi lama, kembalikan commit v5.33 pada klien dan server bersamaan.

## Memilih pengaturan

Buka **Settings → Graphics & FPS → Visibility culling**.

| Pilihan | Kapan digunakan |
| --- | --- |
| **Adaptive** | Pilihan awal. Menggunakan pemeriksaan lengkap. Saat Auto Performance menurunkan kualitas, batas tambahan di tepi layar menyempit dan efek kosmetik yang lebih kecil dari satu piksel bisa dilewati. |
| **Full** | Semua pemeriksaan dengan batas tambahan tetap, tanpa pengurangan efek kecil oleh modul ini. |
| **Frustum only** | Memeriksa batas pandangan dan jarak kamera. Berguna untuk mengecek apakah masalah muncul saat ada tembok atau pintu di antara kamera dan suatu objek. |
| **Off · v5.33** | Menonaktifkan pemeriksaan baru. Penyaringan karakter dan dekorasi bawaan v5.33 tetap bekerja. |

Pada laptop dengan GPU terintegrasi, mulai dari **Balanced**, **Environment detail → Medium**, **Adaptive scenery & shadows** aktif, **Visibility culling → Adaptive** dan **Auto Performance** aktif. Sesuaikan dengan waktu frame pada perangkat Anda.

## Mengukur hasil

1. Di menu utama, di luar room, buka **Settings → Graphics & FPS → Compare culling**. Game membandingkan Off dan Adaptive dengan kamera tetap pada map yang sedang dimuat. Tunggu kedua hasil muncul. Pengaturan tersimpan tetap sama. Pilih **Cancel test** jika ingin berhenti.
2. Perhatikan **p95**. Angka 17 ms berarti sekitar 95% interval frame terukur tidak melebihi 17 ms. Nilai lebih kecil biasanya terasa lebih stabil. Jika FPS sudah dibatasi, periksa juga jumlah segitiga dan waktu frame. Uji menu tidak mencakup beban AI, pemain lain, atau pertempuran.
3. Tekan **F8** saat bermain. Di Rise, coba Attacker Spawn, Mid, A Tree, dan B Market. Berputar cepat, gunakan scope, buka dan tutup gerbang, lalu cek bayangan dekat sudut. Bandingkan dengan Off pada posisi dan pengaturan yang sama.
4. Tekan **Shift+F8** untuk menyimpan JSON. Laporan memuat hasil uji terakhir di `cullingBenchmark` dan data tiap pemeriksaan di `current.performance.culling`. Jika ada benda menghilang, simpan juga screenshot, nama map dan arah kamera.

| Data di JSON | Makna |
| --- | --- |
| staticTotal, staticSkipped, percent | Jumlah dan persentase objek statis berbentuk kotak yang tidak dikirim pada gambar utama. |
| chunks, drawnChunks, cpuMs | Kelompok statis, jumlah yang dikirim, dan waktu CPU untuk seleksi daftar statis. |
| outside, distance, blocked, portals | Objek statis yang dilewati karena posisi di luar pandangan, jarak, tembok atau kombinasi bukaan. |
| shadowSkipped, particles, lights | Penghematan pada proses bayangan statis, efek visual dan lampu. Jangan menjumlahkannya sebagai objek unik. |
| meshes, meshesSkipped | Mesh yang memenuhi syarat pada model Feedworks dan Oceanliner. Grid fisika kedua map ini terpisah dari model tampilan. |

## Cakupan dan batasan

Kelompok statis mengikuti sel 8 × 8 unit dan ketinggian. Tembok penuh serta bukaan di antaranya menentukan apa yang masih bisa terlihat. Dua pintu logam Rise mengikuti kondisi aktual termasuk ketika hancur. Jalur ini tidak mengubah collision, AI, posisi jaringan, hitbox, audio atau damage.

Feedworks dan Oceanliner tetap memakai Three.js WebGL 2. Pemeriksaan mesh di kedua map memakai batas kamera. Grid collision keduanya tidak dipakai untuk menyembunyikan model di balik dinding. Permukaan laut yang bergerak dikecualikan. Renderer Classic tetap menggunakan jalur lamanya tanpa pass bayangan matahari terpisah.

## Hasil pengujian lokal di Rise

Rata-rata delapan arah di Attacker Spawn dengan jeda 45°, Three.js WebGL 2 perangkat lunak, 480 × 240, FOV 100°, skala 100%, TDM siang cerah, detail High. Tanpa bot dan karakter di layar. Bayangan, bloom, post-processing dan Auto Performance dimatikan.

| Per frame | v5.33 | v5.39 Adaptive | Penurunan |
| --- | ---: | ---: | ---: |
| Objek terkirim | 4.799 | 2.296 | 52,2% |
| Segitiga terkirim | 77.066 | 47.022 | 39,0% |
| Draw calls per arah | 8–9 | 8–9 | Tetap |

Perubahan ini mengurangi geometri yang dikirim. Hasil FPS dan waktu frame tergantung pada CPU, GPU, resolusi dan kondisi pertandingan. Ukur pada perangkat yang dipakai bermain.
