# LAKUTEA 3D Video Studio — MCP untuk Claude website

Server MCP jarak jauh untuk membuat video animasi 2D sederhana menggunakan Seedance 2.0 Fast di fal.ai. Prompt diarahkan ke ilustrasi 2D sederhana, bukan 3D.

## Fitur
- `make_lakhutea_video_prompt`: menyusun prompt iklan/cerita dengan beberapa lokasi.
- `create_3d_video`: membuat video dari 1–9 URL gambar referensi publik.
- Lembar referensi karakter 2D disertakan untuk menjaga karakter utama dan karakter pendukung tetap konsisten.
- Referensi visual: interior bata merah, perapian, kayu, radio/TV vintage, ornamen tanduk. Gunakan file logo resmi `assets/lakutea-logo-reference.png` sebagai referensi logo terpisah. Logo asli memuat tulisan melengkung 'LAKUTEA CAFE', wordmark skrip 'Lakutea', dan 'ESTD 2019'. Jangan mengetik ulang atau menggambar ulang logo.

## Persyaratan
- Akun fal.ai dan API key aktif: https://fal.ai/dashboard/keys
- Hosting yang memberi URL HTTPS publik pada port 443 (misalnya Railway).
- Node.js 22+ jika menjalankan secara lokal.

## Deploy di Railway
1. Ekstrak ZIP ini, lalu unggah folder proyek ke repository GitHub.
2. Buat project baru di Railway dan deploy dari repository tersebut.
3. Di Variables, tambahkan:
   - `FAL_KEY` = API key fal.ai.
   - `MCP_API_TOKEN` = token acak panjang yang hanya Anda simpan.
4. Tunggu deploy selesai. Catat domain HTTPS publik yang diberikan Railway.
5. Endpoint MCP adalah `https://DOMAIN-ANDA/mcp`. Tes `https://DOMAIN-ANDA/health` harus menampilkan `{"ok":true,...}`.
6. Jangan menaruh FAL_KEY di Claude. Simpan hanya di Variables server.

## Hubungkan ke Claude website
1. Buka Claude → Customize → Connectors.
2. Pilih Add → Add custom connector (atau Custom → Web, tergantung tampilan akun).
3. Masukkan URL MCP: `https://DOMAIN-ANDA/mcp`.
4. Pilih autentikasi API key / Bearer bila tersedia. Isi dengan nilai `MCP_API_TOKEN`.
5. Simpan, lalu Connect. Aktifkan konektor untuk percakapan yang ingin digunakan.

Catatan: Claude mengakses remote MCP dari cloud Anthropic. Karena itu server wajib publik, HTTPS port 443; alamat localhost tidak dapat dipakai di Claude website. Ketersediaan custom connector dan batasnya mengikuti paket/akun Claude.

## Cara menggunakan di Claude
Contoh:
"Gunakan make_lakhutea_video_prompt untuk membuat konsep video promosi LAKUTEA dengan lokasi: interior rustic referensi, area outdoor taman, dan coffee bar modern. Lalu buat videonya memakai create_3d_video, gunakan URL gambar referensi publik yang saya berikan, 720p, 8 detik, landscape."

## Gambar referensi
Tool `create_3d_video` membutuhkan URL gambar yang dapat diakses publik (HTTPS) karena model video harus mengunduh gambar tersebut. Unggah foto referensi ke penyimpanan gambar tepercaya, lalu berikan URL-nya sebagai `image_urls`. Bisa memakai beberapa URL (maksimum 9). Foto asli yang Anda unggah di chat ini disertakan dalam folder `assets` hanya sebagai salinan referensi lokal; ZIP ini tidak otomatis meng-host foto tersebut.

## Batasan penting
- Model reference-to-video menerima hingga 9 gambar referensi, durasi 4–15 detik atau auto, resolusi 480p/720p, dan beberapa rasio aspek.
- Satu pemanggilan menghasilkan satu klip, bukan otomatis film panjang multi-klip yang sudah diedit. Untuk video lebih panjang, buat beberapa klip terpisah lalu gabungkan dengan editor video.
- Biaya pembuatan dibebankan oleh fal.ai sesuai model, durasi, dan ketentuan akun. Uji dengan klip pendek terlebih dahulu.
- Jangan masukkan foto pribadi atau materi berhak cipta tanpa hak/izin yang sesuai.

## Pengembangan berikutnya
Untuk produksi, tambahkan antrean job/webhook, penyimpanan hasil, kontrol kuota, logging privat, dan autentikasi OAuth. Versi awal ini memakai token Bearer bersama untuk melindungi endpoint.


## Logo resmi Lakutea
- File logo dari pengguna disertakan di `assets/lakutea-logo-reference.png`.
- Urutan gambar yang disarankan untuk `create_3d_video`: `image_urls[0]` = foto lokasi; `image_urls[1]` = logo resmi; `image_urls[2]` = lembar referensi karakter.
- Prompt mengarahkan model untuk merujuk logo sebagai `@Image2` dan mempertahankan bentuk aslinya.
- Untuk hasil logo yang benar-benar tajam dan identik (terutama teks kecil `ESTD 2019`), tambahkan file PNG asli sebagai overlay di tahap editing akhir. Generator video dapat mengubah detail huruf saat menganimasikan gambar.


## Karakter animasi 2D yang konsisten
File `assets/lakutea-character-reference-sheet.png` adalah lembar referensi karakter untuk produksi:
- Karakter utama: perempuan muda bergaya ilustrasi 2D sederhana, rambut cokelat disanggul, kaus krem, apron cokelat. Ini adalah karakter utama yang harus dipakai kembali.
- Karakter pendukung: pelanggan perempuan berambut panjang dan pelanggan laki-laki berambut pendek; boleh menambah pelanggan latar, tetapi jangan mengubah desain karakter yang sudah ditetapkan.
- Selalu kirim lembar karakter sebagai gambar referensi ketiga (`@Image3`) dalam setiap pembuatan video.
- Ulangi instruksi konsistensi karakter dalam prompt: wajah, gaya rambut, pakaian, proporsi, dan warna harus sama di setiap adegan.
- Untuk konsistensi terbaik, gunakan gambar referensi karakter yang sama pada setiap generasi. Model video tetap dapat sedikit mengubah detail; hasil akhir perlu diperiksa.
