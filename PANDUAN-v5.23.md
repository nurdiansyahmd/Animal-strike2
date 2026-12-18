# Animal Strike v5.23 · Karakter 3D dan buaya

18 Desember 2026 • Paket pembaruan dari v5.22

## Cara memasang di Render

1. Simpan commit terakhir proyek v5.22. Jika Anda mengedit sendiri file yang sama sejak v5.22, gabungkan perubahan lokal sebelum mengganti file.
2. Ekstrak isi ZIP ke direktori utama proyek yang berisi AnimalStrike.html dan server.js. Gabungkan folder src, editor, dan tests tanpa menghapus file lain. Pertahankan Assets, vendor, cloud.js, dan konfigurasi yang sudah ada.
3. Jalankan npm test, lalu npm start. Gunakan Node.js 22 atau lebih baru untuk menjalankan juga pengujian WebSocket. Periksa halaman [game lokal](http://localhost:8080/) dan pilih Crocodile di Locker.
4. Setelah pertandingan aktif selesai, deploy perubahan klien dan server bersama melalui alur Render yang biasa Anda gunakan. Biarkan pengaturan Supabase dan variabel lingkungan tetap sama. Tidak ada perubahan skema, dependensi, atau unduhan model tambahan.
5. Minta semua pemain memuat ulang halaman. Gunakan Ctrl+F5 jika browser masih menampilkan versi lama. Untuk kembali ke v5.22, pulihkan commit sebelumnya pada klien dan server bersama-sama.

## Mencoba karakter baru

- Buka **Locker → Animals → Inspect 3D**. Di layar lebar, tombol ini juga ada di samping karakter di lobi.
- Geser model untuk memutar. Pilih **Close-up** untuk melihat wajah, **Hide headgear** untuk menyembunyikan aksesori selama pratinjau, dan panah untuk berpindah. Perlengkapan di pertandingan tetap sama.
- **Crocodile** tersedia sejak level 1. Kucing, rubah, dan panda dapat dilihat sebelum terbuka. Untuk memakainya, capai level 5, 12, dan 20 sesuai urutan.
- **Select** menyimpan pilihan karakter. Coba di ruang bot offline atau bersama pemain lain. Dalam tampilan orang pertama, perhatikan sarung tangan dan tangan yang memegang senjata. Model lengkap terlihat di pratinjau dan pada karakter lain di arena.
- Perubahan bersifat visual. Moncong, tanduk, telinga, aksesori, dan ekor tidak menambah area terkena peluru. Tidak ada bonus statistik atau skill baru.

## Pengaturan detail

Buka **Settings → Graphics & FPS → Character models (Three.js)**.

| Pilihan | Perilaku |
| --- | --- |
| Detailed · adaptive | Pilihan bawaan. Menggantikan Smooth. Jarak dan tingkat Auto Performance menentukan detail. Mulai dari sini untuk grafis terintegrasi. |
| Detailed · high | Mempertahankan detail wajah, pakaian, dan aksesori hingga jarak yang lebih jauh dengan beban grafis lebih tinggi. |
| Classic blocks | Memakai bentuk balok, termasuk versi buaya. Pilihan Classic yang telah tersimpan tetap berlaku. |

Model detail di arena tersedia melalui Three.js WebGL 2 dan WebGPU. Renderer Classic memakai bentuk balok. Pratinjau lobi memakai satu kanvas WebGL 2 saat Three.js aktif dan tidak mengganti renderer pertandingan. Jika model terlihat kotak, cek renderer lewat F8 dan pastikan pengaturan karakter tidak berada di Classic blocks.

Pada laporan diagnostik, lihat current.characters.selected, current.characters.model, current.renderer, current.performance.p95Ms dan current.triangles. Nilai model internal smooth berarti Detailed · adaptive. Angka segitiga di laporan mencakup keseluruhan scene. Pada uji model karakter tanpa senjata dengan perlengkapan awal, jarak 2 meter menghasilkan sekitar 22–31 ribu segitiga per karakter dan jarak 48 meter sekitar 1.800. FPS aktual bergantung pada perangkat, map, jumlah pemain dalam pandangan, dan pengaturan grafis.

## Pemeriksaan setelah deploy

- Pastikan kedua pemain memakai v5.23. Pilih buaya di satu klien, masuk ke room yang sama, dan pastikan pemain kedua melihat buaya.
- Coba berjalan, merunduk, memanjat, membidik, mengganti senjata dan melakukan reload. Cek juga tampilan setelah respawn.
- Jika karakter baru tidak tersedia atau muncul sebagai sapi di klien lain, cek versi server dan muat ulang kedua klien. Jika model detail tidak tampil, pastikan src/render/character-meshes.js ikut terunggah.
- Jika FPS turun saat banyak karakter berdekatan, pilih Detailed · adaptive dan aktifkan Auto Performance. Bandingkan pada map dan posisi kamera yang sama.
