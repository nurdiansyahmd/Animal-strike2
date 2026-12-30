# Animal Strike v6.5 — Kamera FPS per karakter

## Instalasi

Pilih salah satu paket. Ekstrak **Full** ke folder baru. Jika sudah memiliki proyek v6.4, buat salinan cadangan lalu ekstrak **Camera Update** ke folder v6.4 yang berisi server.js. Izinkan penggantian berkas versi lama. Jika Anda sudah mengubah kode sendiri, gabungkan perubahan di salinan proyek terlebih dahulu.

Gunakan Node.js 22.13+ atau 24. Dari terminal di folder proyek jalankan

```sh
npm ci
npm run studio
```

Biarkan terminal tetap terbuka. Buka http://127.0.0.1:8080/ atau alamat yang muncul di terminal. Gunakan Chrome atau Edge desktop dengan WebGL 2. Pilih **Play as Guest** atau masuk dengan akun, isi nickname dan tutup News. Buka **Training Ground → Character Studio**, tempel **Developer key** dari terminal lalu pilih **Enter Studio**. Kunci lokal berubah saat server dimulai ulang. Untuk menutupnya tekan Ctrl+C.

## Kalibrasi Fox

1. Pilih **fox → Camera**. Mode **Split** menampilkan FPS di kiri dan model TPP di kanan. Angka dalam meter menunjukkan tinggi kamera terhadap titik dasar karakter. Klik **Frame head** atau tekan F untuk melihat detail kepala. **Full body** mengembalikan tampilan seluruh karakter.
2. Pilih **Auto Eye** untuk memakai titik tengah kedua tulang mata saat tersedia. Fox memakai estimasi dari tulang Head. **Head Bone** mengikuti pusat tulang dan menyediakan pilihan tulang lain pada model impor. **Manual** memakai tinggi Eye level. Jika tulang tidak dikenali, Studio memakai tinggi manual. Preset lama tanpa data dudukan kamera juga memakai Manual.
3. Pilih **Pick on face** dan klik pangkal hidung di TPP untuk menempatkan kamera pada permukaan model. Periksa juga dari depan agar lensa tidak bergeser ke satu sisi. Garis oranye memperlihatkan arah dan bidang pandang. **Reset offset** menghapus pergeseran dan rotasi pada posisi penyuntingan saat ini.
4. Saat animasi berhenti, tekan G dan geser mouse untuk mengikuti bidang layar TPP. Tekan G, Y, 0.05, Enter untuk menaikkan kamera 5 cm. Nilai Z negatif bergerak maju. Tekan R lalu X, Y atau Z untuk rotasi dalam derajat. Tahan Shift untuk gerakan halus, Esc untuk batal dan Ctrl+Z untuk urungkan. Tekan I untuk menyimpan keyframe di trek FPS camera.
5. Atur **FPS FOV** untuk dunia dan **Weapon FOV** untuk tampilan senjata. Balisong mempertahankan pembingkaian khusus di pertandingan. Di **Motion & collision**, atur peredaman, pengaruh rotasi kepala, penurunan saat jongkok, ayunan langkah, gerak lateral, efek mendarat dan jarak aman dari penghalang. Mulailah dengan Head rotation nol agar arah pandang tetap stabil.
6. Bandingkan Aim, Walk dan Crouch. Coba **Test Play**, lalu kembali dengan **Back to Studio**. Kamera mendeteksi penghalang yang memiliki collider di Training Ground dan menggunakan pemeriksaan geometri dunia di pertandingan.

## Penyimpanan dan penerapan

| Perintah | Dampak |
| --- | --- |
| Save atau Ctrl+S | Menyimpan preset di browser, termasuk trek animasi. |
| Presets → Save to DB | Menyimpan preset privat di server. Preset juga dapat dipindahkan melalui JSON. |
| Camera → Apply locally | Memakai kamera untuk pertandingan offline di browser dan alamat yang sama. Perhitungan kamera menyertakan skala model saat disimpan. Gunakan Clear local untuk menghapusnya. |
| Camera → Publish | Menerbitkan profil kamera karakter bawaan pada server yang sedang digunakan. Pemain perlu memuat ulang game. Profil lokal hanya didahulukan saat offline. |
| Load local atau Load server | Membuka pengaturan tersimpan di editor. Reset camera mengembalikan nilai di editor. Unpublish mencabut profil server. |
| Presets → Publish to game | Menerbitkan skala visual karakter secara terpisah. |

Apply locally dan Publish memakai nilai offset dari frame yang sedang ditampilkan. Kamera tetap mengikuti pose sesuai mode yang dipilih. Trek keyframe lengkap tetap tersimpan di preset. Bake to GLB mengekspor kerangka dan animasi tubuh. Model FBX atau GLB yang baru diimpor dapat diuji di Studio dan Test Play. Penerapan ke pertandingan tersedia untuk sepuluh karakter bawaan.

Untuk profil pertandingan, batas offset tiap sumbu adalah ±0,60 m, rotasi ±45° dan FOV 35–110°. Dalam pertandingan online, klien memakai profil server, mengaktifkan pemeriksaan penghalang dan membatasi perpindahan kamera hingga 23 cm dari posisi mata standar. Hitbox tetap sama. Jika profil belum diterapkan, pertandingan memakai kamera bawaan.

## Pemeriksaan proyek

Jalankan `npm test` untuk rangkaian pengujian. Perhitungan kamera ada di `src/camera65.js`, pengikatan tulang di `training/camera.mjs`, panel di `studio-server/editor.mjs`, API di `studio-server/api.cjs` dan kamera pertandingan di `AnimalStrike.html`. Panduan v6.4 di paket lengkap menjelaskan pengaturan server, hak akses, rig dan animasi lebih lanjut.
