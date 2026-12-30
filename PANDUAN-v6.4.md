# Animal Strike v6.4 — Training Ground dan Character Studio

Versi 30 Desember 2026. Panduan ini memakai nama tombol yang tampil di game. Editor dirancang untuk Chrome atau Edge desktop dengan WebGL 2, keyboard, dan mouse. Untuk tampilan Split, disarankan lebar jendela minimal 1280 piksel.

## Mulai dari komputer sendiri

1. Pilih satu paket. Ekstrak **Full** ke folder baru. Bila memakai **Studio Update**, salin dulu proyek v5.79 Full ke folder cadangan, kemudian ekstrak Update ke folder proyek yang berisi `server.js` dan `package.json`. Izinkan penggantian berkas versi lama. Jangan menimpa modifikasi pribadi yang belum dicadangkan.
2. Gunakan Node.js 22.13+ atau 24. Buka terminal di folder proyek.
3. Jalankan perintah berikut.

```sh
npm ci
npm run studio
```

4. Biarkan terminal terbuka. Buka [Animal Strike lokal](http://127.0.0.1:8080/) atau alamat yang tampil di terminal. Saat pertama masuk, pilih **Play as Guest** atau login, isi nickname, lalu tutup jendela berita.
5. Dari lobi pilih **Training Ground → Character Studio**. Tempel **Developer key** dari terminal ke dialog dan klik **Enter Studio**. Kunci berlaku selama proses berjalan. Setiap kali perintah dijalankan ulang, kunci berganti.
6. Untuk menghentikan server, tekan Ctrl+C di terminal. Gunakan alamat yang sama saat kembali agar penyimpanan browser tetap terbaca. `localhost` dan `127.0.0.1` memakai ruang penyimpanan yang berbeda.

Mode `npm run studio` hanya mendengarkan koneksi di 127.0.0.1. Jangan membuka HTML langsung dari File Explorer. Modul, aset dan API perlu diakses lewat server. Jika ingin memulai sebagai pemain, jalankan `npm start`. Training Ground terbuka untuk pemain dan tamu. Tanpa kredensial admin atau kunci developer, permintaan modul editor dan data privat akan ditolak oleh server.

## Percobaan pertama — sesuaikan ukuran Fox

1. Buka **Compare**. Sepuluh karakter berdiri di depan garis tiap 10 cm dengan mannequin 1,80 m di kanan. Bandingkan tinggi mata, bahu, dan telapak kaki pada pose Idle. Telinga atau topi bisa membuat tinggi keseluruhan berbeda.
2. Buka **Character Studio** dan pilih **fox** di kiri. Di **Model**, tekan **Pause**, pilih **Character**, lalu pertahankan **Linked** agar perbandingan ketiga sumbu tetap sama.
3. Tekan **S**, ketik `1.05`, lalu **Enter** untuk memperbesar 5% dari ukuran saat ini. Untuk ukuran absolut, isi nilai Scale di panel kanan. **Fit 1.80 m** memakai batas geometri pose yang sedang tampil, termasuk telinga.
4. Klik **Compare roster** untuk melihat hasil. Gunakan **Back to Studio** untuk kembali. Model impor yang aktif juga bisa dibandingkan di posisi **IMPORT**.
5. Di **Presets**, beri nama, misalnya `Fox-105`, lalu **Save local** dan **Export JSON**. Klik **Test Play** untuk menguji target, pandangan dan hitbox.
6. Jika ingin membagikan ukuran karakter bawaan kepada pemain di server, klik **Publish to game** dan konfirmasi. Muat ulang klien. Publikasi hanya menerapkan skala XYZ statis 0,75–1,40 pada model Detailed yang hidup. Untuk membatalkan, set ketiga sumbu ke 1 dan publikasikan ulang. Aturan hitbox, jangkauan, pergerakan dan progres pertandingan tetap sama. Skala ekstrem bisa membuat siluet berbeda dari area hit pemain.

## Training Ground

| Mode | Kegunaan |
| --- | --- |
| Range | Pilih karakter, senjata dan jarak 5, 10, 20, 30, 50 atau 100 m. Aktifkan Moving, Hitbox, Head only atau amunisi tak terbatas. Target yang kalah muncul kembali. |
| Compare | Lihat seluruh karakter pada gerak yang sama. Gunakan Idle untuk membandingkan tinggi dan Walk untuk membandingkan langkah. |
| Orbit | Pilih satu karakter dan animasi. Seret untuk memutar dan gunakan roda mouse untuk zoom. |
| Dynamics | Uji peti pecah, tong, benturan, dan senjata jatuh dengan Rapier. Tembak peti dua kali. Tekan G lagi untuk mendapatkan pengganti. |

Klik pertama di FPS mengunci kursor. Gunakan WASD untuk bergerak, Shift untuk berjalan, C untuk berjongkok, Space untuk melompat, klik kiri untuk menembak, klik kanan untuk membidik, R untuk isi ulang, G untuk menjatuhkan senjata dan Esc untuk melepas kursor. **Reset** mengulang latihan. Simulasi, skor dan damage di area latihan bersifat lokal. Senjata memakai aturan latihan bersama, termasuk kapasitas 30 jika amunisi dibatasi. Latihan ini tidak mereplikasi setiap statistik, proyektil, atau efek skin dalam pertandingan.

## Kontrol Studio

| Kontrol | Fungsi |
| --- | --- |
| G, R, S | Pindah, rotasi, skala. X/Y/Z mengunci sumbu. Ketik angka dengan titik desimal. Enter atau klik kiri menerapkan perubahan. Esc atau klik kanan membatalkan. |
| Alt + G/R/S | Setel ulang komponen terpilih. |
| Seret label X/Y/Z atau slider | Geser untuk mengubah nilai. Tahan Shift untuk ketelitian 10 kali lipat, Alt untuk gerakan cepat, Ctrl untuk mengikuti interval. Tombol ↑ atau ↓ juga bekerja pada kolom angka. |
| Tombol tengah mouse di TPP | Orbit. Shift + seret menggeser tinggi pandangan. Ctrl + seret atau roda mouse mengatur jarak. F mengembalikan framing. |
| Space, ← dan → | Putar atau jeda, mundur atau maju satu frame. |
| I dan Delete | Sisipkan atau hapus keyframe pada target aktif. Seret penanda berlian di timeline untuk memindahkan waktunya. |
| Ctrl+Z, Ctrl+Shift+Z atau Ctrl+Y | Undo dan redo pengaturan serta marker. Rebuild rig, penggantian model, dan sapuan cat bobot tidak tercakup dalam riwayat transform. |
| Ctrl+S | Simpan preset lokal bernama. |

Saat menjeda animasi, pilih tulang di pohon kiri atau klik titik di TPP. Jika shortcut tidak merespons, keluar dari kolom angka dengan Enter. Saat memilih marker rig gunakan G untuk memindahkan sendi. Posisi dalam meter, rotasi dalam derajat.

## Impor, rig dan animasi

1. Pilih **Import FBX / GLB**. Gunakan satu berkas mandiri dengan tekstur tertanam, Y ke atas, arah depan model ke −Z. Batas masukan 160 MiB. Untuk model besar, kurangi poligon sebelum impor. Model generik dinormalisasi ke tinggi sekitar 1,86 m. Tekstur eksternal, shader vendor, kompresi dengan decoder khusus, dan struktur tulang yang sangat berbeda bisa memerlukan konversi di Blender.
2. Jika sudah bertulang, coba klip **File /** di daftar animasi. Di **Rig → Auto map**, periksa pasangan **Source** dan **Target**. Koreksi tulang yang berbeda nama. **Preview Walk** memakai gerak Fox. Sumbu lokal atau bind pose yang tidak cocok bisa memerlukan koreksi di Blender.
3. Jika belum bertulang, buka **Rig → Markers**. Sesuaikan pusat sendi dari beberapa sudut. Matikan **Mirror L / R** bila karakter asimetris. Gunakan **No tail / ears** bila bagian itu tidak ada. Untuk FBX Fox asli yang cocok persis, Studio memakai mesh hasil optimasi yang dibundel, melepas data skin, lalu menghitung rig dan bobot ulang. Cara ini menghindari pemuatan ulang geometri sumber berukuran besar.
4. Untuk ekor tambahan, pilih Pelvis, buka **Add rig component**, pilih Tail dan tentukan jumlah tulang. Klik **Pick start** lalu pangkal ekor di TPP, dilanjutkan **Pick end** dan ujungnya. Sesuaikan kedalaman dengan koordinat, lalu klik **+ Add chain**. Untuk Ear atau Jaw gunakan Head sebagai induk. Custom dapat digunakan untuk rantai lain. Titik ini memerlukan geometri yang sudah ada pada model.
5. Klik **Generate rig + skin**. Template humanoid hewan menghitung hingga empat bobot per verteks menurut kedekatan dengan segmen tulang. Maksimal 100 marker dan 480 ribu verteks setelah optimasi untuk proses binding. Rebuild mengganti bobot dan animasi asli di salinan kerja. Simpan hasil sebelumnya terlebih dahulu.
6. Di **Pose bones**, pilih tulang lalu gunakan **Weight colours** dan **Paint brush** untuk memperbaiki deformasi. Atur radius dan kekuatan. Shift membalik fungsi kuas. Periksa bahu, lutut dan pangkal ekor pada beberapa gerakan.
7. **Animation** menyediakan Idle, Walk, Run, Backpedal, StrafeLeft, StrafeRight, Crouch, CrouchWalk, Jump, Aim, Shoot, Reload, Slash, Throw, Hit dan Down. Sesuaikan langkah, tinggi kaki, kemiringan, laju, transisi dan IK. Gunakan **Auto key** atau I untuk merekam koreksi di atas animasi dasar. Timeline memakai 30 frame per detik. Sembilan karakter lama memakai bagian tubuh kaku dengan sendi terpisah. Fox memakai skinned mesh 33 tulang.
8. **Camera** mengatur Split, FPS, TPP, pembagian viewport, tinggi mata dan FOV. FPS memakai rig tangan dan senjata Animal Strike, TPP memakai badan karakter. Keduanya memakai waktu yang sama. Edit **FPS arms**, **FPS camera** dan **Weapon** secara terpisah untuk menyesuaikan sudut pandang.
9. **Physics** mengatur rantai brush untuk ekor dan ear untuk telinga. Tersedia preset, kurva kekakuan empat titik, redaman, gravitasi, inersia, angin, sudut maksimum, pengaruh, radius, bidang lantai dan bola tubuh. Uji **Impulse**, **Ragdoll** dan **Stand**. Ragdoll sederhana bergantung pada nama sendi Fox. **Materials** mengatur tint, roughness, metallic, normal, emission dan wireframe. **Hitbox** mengubah tiga zona latihan dan pengali damage.
10. Gunakan **Clip GLB** untuk klip aktif atau **All 16** untuk seluruh gerak dasar. Ekspor menyertakan badan, tulang dan transform karakter pada 30 fps. Blender dapat memisahkan masing-masing klip menjadi aksi Armature dan CharacterRoot. Senjata, kamera, tangan FPS dan pengaturan latihan tetap ada di preset. Simpan JSON bersama GLB.

## Penyimpanan dan pemulihan

| Pilihan | Isi dan lokasi |
| --- | --- |
| Save local, Load local, Restore draft | JSON di localStorage browser. Nama preset dan karakter menentukan slot. Draft membantu melanjutkan perubahan terakhir. |
| Keep file, List files | Menyimpan salinan model impor di IndexedDB setelah dipilih. Buka nama file untuk mengimpor ulang, lalu muat preset yang sesuai. Tombol × menghapus salinan lokal setelah konfirmasi. |
| Export JSON, Import JSON | Pengaturan model, marker, bobot yang diedit, mapping, transform, keyframe, material, fisika dan kamera. Pilih model dengan nama yang sama dahulu. |
| Save to DB, Refresh | Preset privat bersama developer dan admin. Maksimal 4 MiB per permintaan. Nama identik akan menimpa versi sebelumnya. |
| Publish to game | Hanya skala visual karakter bawaan. Model impor dan hitbox latihan tetap di Studio dan Training Ground. |

File sumber tidak ikut masuk ke JSON atau database. Untuk pindah komputer, bawa juga model asli yang sama. Menghapus data situs menghapus salinan model dan preset lokal. Jika kuota browser habis, simpan JSON dan GLB ke disk.

## Konfigurasi server

- Dengan Node.js 22.13+ dan tanpa `DATABASE_URL`, preset memakai SQLite pada `studio-server/data/presets.db`. Gunakan penyimpanan persisten pada hosting. Node lama tanpa modul SQLite bawaan menggunakan file JSON cadangan. `STUDIO_DATA_DIR` dapat diarahkan ke direktori privat di luar root situs. Jangan salin folder data ke paket distribusi.
- Server yang sudah memakai Supabase memerlukan `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` dan `ADMIN_EMAILS` yang dipisah koma. Isi semuanya di lingkungan server. Akun harus login dan lolos pemeriksaan admin yang sudah dipakai Animal Strike. Aplikasi membuat tabel `as_studio64` dan mengaktifkan RLS. Gunakan koneksi server dengan hak pembuatan dan akses tabel yang sesuai.
- Jalankan `npm start` untuk server reguler. Bila memang diperlukan, `STUDIO_KEY` dapat diisi kunci acak panjang khusus server, setidaknya 16 byte. Gunakan HTTPS di luar komputer sendiri. Jangan memasukkan kunci tersebut ke HTML atau membagikan log terminal. Akses pemain ke tombol Studio hanya membuka dialog otorisasi.
- Jalankan `npm test` untuk regresi. `tests/studio64.mjs` menguji server terisolasi dan penyimpanan sementara. Verifikasi admin memakai pengganti layanan identitas saat tes, sehingga login Supabase nyata perlu diuji terpisah pada hosting yang dipakai.
- Simulasi Rapier berjalan di Training Ground. Pengujian lokal 60 kotak selama 300 langkah membandingkan dua engine pada adegan kecil. Dua putaran setelah pemanasan menghasilkan P95 sekitar 1,06–1,12 ms untuk Rapier dan 1,35–1,51 ms untuk Jolt. Median Jolt lebih rendah. Hasil ini tidak mengukur FPS laptop atau performa pertandingan. Untuk mengulang di folder uji terpisah, salin `scripts/studio-benchmark.mjs`, pasang `@dimforge/rapier3d-compat@0.21.0` serta `jolt-physics@1.1.2`, lalu jalankan `node studio-benchmark.mjs`. Kedua paket npm tersebut hanya diperlukan untuk benchmark.

