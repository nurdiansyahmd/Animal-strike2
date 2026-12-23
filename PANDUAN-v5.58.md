# Animal Strike v5.58 — Spike di Bomb Mission

## Cara memasang

Paket ini hanya berisi perubahan dari v5.57.1 (Mirage Relay). Simpan salinan proyek atau buat commit sebelum menimpa file. Jika Anda mengubah sendiri file yang sama sejak v5.57.1, gabungkan perubahan lokal terlebih dahulu.

1. Ekstrak ZIP ke folder utama yang berisi `AnimalStrike.html` dan `server.js`. Gabungkan folder yang ada. Pertahankan huruf besar dan kecil pada nama file.
2. Pastikan `Assets/models/objectives/Spike_Plant.glb` dan `src/render/spike558.mjs` ikut masuk ke Git. Jika aturan Git mengabaikan GLB, tambahkan file itu secara khusus dengan `git add -f Assets/models/objectives/Spike_Plant.glb`.
3. Gunakan konfigurasi Render yang sudah ada. Commit dan push perubahan ke branch yang terhubung ke Render, lalu jalankan deploy jika deploy otomatis dinonaktifkan. Tetap gunakan perintah start yang lama. Tidak ada perubahan tabel, kredensial Supabase, atau dependensi npm.
4. Setelah server aktif, semua pemain perlu memuat ulang halaman dengan **Ctrl + F5** dan masuk ke room baru. Periksa nomor versi **5.58** di game.

## Cara bermain

- Setiap awal ronde Bomb Mission, satu pemain manusia dari tim penyerang (T) dipilih secara acak. Pemain yang sama bisa terpilih lagi. Jika tidak ada pemain manusia di tim T, bot penyerang dipilih. Pemain bertahan dan klon tidak ikut undian.
- Pembawa mendapat petunjuk **SPIKE · G DROP**. Rekan setim melihat nama pembawa. Tekan **G** untuk menjatuhkan Spike ke depan. Jika sedang memasang, pemasangan dibatalkan. Saat pembawa mati, Spike jatuh di lokasinya.
- Rekan penyerang bisa langsung mengambilnya dengan berjalan mendekat. Jika Spike jatuh tepat di kaki Anda karena terhalang dinding, menjauhlah sedikit lalu dekati kembali. Bot juga bisa mengambil Spike.
- Di site A atau B, berdirilah di tanah lalu tahan **E** selama **3,2 detik**. Lepaskan E untuk membatalkan. Setelah terpasang, waktu hitung mundur adalah **40 detik**. Pemain CT bisa menjinakkan Spike dengan menahan **E** di dekatnya selama **5 detik**.

## Model dan performa

Game memuat salinan GLB khusus untuk Bomb Mission. Geometri dan kedua klip animasi asli dipertahankan. Detail tekstur dan cahaya digabung ke dalam satu tekstur untuk versi game. Tampilan material dapat sedikit berbeda dari tampilan di Blender. Simpan GLB sumber sebagai master untuk penyuntingan.

Gerakan awal penempatan berlangsung 0,8 detik. Klip `Plant` diputar selama 2,4 detik, kemudian `Active` berulang sampai Spike dijinakkan atau meledak. Host mengatur kepemilikan dan waktu. Setiap perangkat memainkan animasi berdasarkan progres ronde.

Dari dekat, model dirender dengan satu draw call. Game menggunakan bentuk sederhana saat model sedang dimuat atau terlihat dari jauh. Jika bentuk sederhana tetap muncul dari dekat, cek respons HTTP 200 untuk GLB dan modul di atas, lalu cari pesan `[Spike]` di konsol browser.

## Pemeriksaan lokal

Jalankan `npm test` untuk menguji gameplay dan jaringan. Jalankan `npm start`, buka game melalui server, lalu coba bertukar pembawa di room Bomb Mission dengan dua penyerang. Cek bahwa petunjuk HUD ikut berpindah dan hanya pembawa yang dapat memasang Spike.
