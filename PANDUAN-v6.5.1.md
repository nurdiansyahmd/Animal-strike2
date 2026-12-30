# Animal Strike v6.5.1 — Publish to game

## Memasang perbaikan

Pilih satu paket. Ekstrak Full ke folder baru, atau ekstrak Scale Update ke salinan proyek v6.5 yang berisi `server.js`. Cadangkan modifikasi pribadi dan folder `studio-server/data`. Paket tidak menyertakan database pengguna.

Hentikan proses server lama dengan Ctrl+C. Gunakan Node.js 22.13+ atau 24, buka terminal di folder proyek dan jalankan

```sh
npm ci
npm run studio
```

Buka alamat yang tercetak di terminal, biasanya http://127.0.0.1:8080/. Muat ulang tab lama dengan Ctrl+F5. Salin Developer key dari terminal. Dari lobi masuk ke **Training Ground → Character Studio**, tempel kunci dan pilih **Enter Studio**. Untuk server bersama, perbarui juga kode server, jalankan ulang proses aplikasi dan gunakan akun admin. Penerbitan hanya berlaku pada server tempat Studio dibuka.

## Mengubah ukuran tanpa mengubah hitbox

1. Pilih karakter bawaan, misalnya **fox**. Buka **Model** dan pilih **Character** di panel Transform. Pilih **Linked** untuk menjaga proporsi, atau **Free** untuk mengatur X, Y dan Z secara terpisah.
2. Isi X dengan `1.6` lalu tekan Enter untuk skala absolut 160% pada sumbu tersebut. Jika sebelumnya semua sumbu bernilai 1 dan Linked aktif, ketiganya menjadi 1,6. Pintasan S lalu angka adalah pengali relatif. Tekan **F** untuk menyesuaikan bingkai TPP dengan ukuran baru. **Fit 1.80 m** mengubah ukuran model, sedangkan F hanya mengubah sudut pandang dan jarak tampilan.
3. Periksa **Publish scale** di Model atau Presets. **Current** adalah skala yang terlihat di frame aktif dan **Server** adalah nilai terakhir yang dibaca dari server. Jika animasi memakai keyframe, hentikan di frame yang dikehendaki. Tombol menyimpan satu skala XYZ untuk semua pose karakter itu.
4. Klik **Publish to game** sekali. Tombol langsung menerapkan skala untuk semua pemain di server. **Published · verified** berarti editor sudah membaca ulang nilai yang sama. Jika **Publish failed** muncul, baca pesan di bawah nilai server. Pastikan proses server menggunakan v6.5.1 dan kunci atau sesi admin masih berlaku.
5. Periksa **Inspect 3D**, **Compare roster**, atau karakter yang sama di pertandingan. Tampilan lobi dan Inspect 3D menyesuaikan jarak untuk model besar dan menampilkan pengali ukuran. Kamera FPS milik pemain tidak memperlihatkan seluruh tubuhnya. Di pertandingan, model Classic dan Detailed yang hidup memakai skala ini. Pemain dengan koneksi aktif pada server yang sama menerima pembaruan. Jika koneksi sempat terputus, kembali ke tab permainan atau muat ulang.
6. Untuk mengembalikan ukuran standar, gunakan tombol reset pada baris Scale hingga Current menunjukkan 1 × 1 × 1. Publikasikan kembali.

Rentang lama 0,75–1,40 sudah dilepas. Setiap sumbu harus bernilai positif, terbatas secara numerik, dan dapat diproses grafis. Skala 0 menghilangkan dimensi dan angka negatif membalik model. Ukuran ekstrem bisa menembus lingkungan atau menyimpang jauh dari hitbox. Hitbox, kecepatan, dan aturan permainan tetap sama.

**Save** menyimpan preset lokal. **Save to DB** menyimpan preset privat. **Camera → Publish** menerbitkan pengaturan kamera tersendiri. **Publish to game** di bagian Publish scale hanya mengirim skala visual karakter bawaan. Pose, material, berkas FBX/GLB impor dan trek animasi tetap di Studio atau preset.

Untuk fitur kamera lihat PANDUAN-v6.5.md. Petunjuk publikasi ukuran di panduan v6.4 digantikan oleh panduan ini.
