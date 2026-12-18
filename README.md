# Faktorial Iteratif vs Rekursif: Formasi Posisi Pemain

Tugas Besar Analisis Kompleksitas Algoritma, Semester Ganjil 2026/2027
S1 Informatika, Telkom University Kampus Surabaya

**Kelompok:** A DAY IN MY LIFE (Kelas IF-05-04)

| No. | Nama anggota | NIM |
| --- | --- | --- |
| 1 | Moreno Maheswara Anggoro | 108072500044 |
| 2 | Auzan Aditya F | 108072500004 |
| 3 | Arian Zakky Choiruli | 108072500051 |

Dosen pengampu: Affifah Mutiara Pertiwi, S.Kom., M.Cs.

Aplikasi web untuk **menghitung banyaknya kemungkinan susunan formasi**: 11 posisi di lapangan diisi dari **N pemain yang tersedia**, dengan skala N bersumber dari dataset FIFA17 (misalnya satu skuad 18–33 pemain, sampai seluruh 17.560 pemain).

Banyak susunan formasi = P(N, 11) = N × (N − 1) × … × (N − 10) = **N! / (N − 11)!**

Perhitungan memakai algoritma faktorial **iteratif** dan **rekursif**: hitung N!, lalu bagi dengan (N − 11)!. Running time keduanya dibandingkan pada berbagai N.

Kedua algoritma ditulis dalam **C++** (`src/faktorial.cpp`), lalu dikompilasi ke **WebAssembly** supaya bisa dijalankan di browser. HTML, CSS, dan JavaScript hanya dipakai untuk antarmuka, pengukuran waktu, tabel, dan grafik.

## Fitur

- **Hitung formasi** (halaman utama): isi satu atau beberapa jumlah pemain N dipisah koma (11 sampai 40.000) atau pilih nilai dari dataset, pilih formasi untuk tampilan lapangan, lalu lihat banyak susunan formasi, rincian pilihan per posisi, waktu tiap algoritma, grafik running time sampai N, dan contoh susunan dengan nama pemain dataset
- Pilihan algoritma iteratif, rekursif, atau keduanya
- Input ukuran data (jumlah pemain N), dengan preset dari dataset FIFA17, standar tugas, dan uji batas memori
- Tabel perbandingan running time, bisa disalin sebagai CSV
- Grafik running time (skala log-log dan linear)
- Uji batas memori: memperlihatkan titik ketika rekursif gagal karena stack overflow (di Chrome sekitar N = 25.000)
- Papan skor yang menampilkan skor akhir setelah 3 putaran pengujian
- Panduan dan penjelasan istilah untuk pengguna awam

## Struktur folder

```
index.html              halaman aplikasi
css/style.css           tampilan
js/app.js               logika antarmuka, pengukuran waktu, tabel, grafik
js/data-pemain.js       nama pemain FIFA17 untuk contoh susunan (hasil scripts/olah_dataset.py)
js/faktorial-wasm.js    program C++ dalam bentuk WebAssembly (hasil build.sh)
src/faktorial.cpp       ALGORITMA: faktorial iteratif dan rekursif, P(N, 11) = N! / (N − 11)! (C++)
wasm/faktorial.wasm     hasil kompilasi C++ ke WebAssembly
build.sh                skrip kompilasi C++ ke WebAssembly
scripts/olah_dataset.py skrip pengolah dataset FIFA17
```

## Menjalankan di komputer sendiri

Cukup buka `index.html` dengan Chrome, Edge, atau Firefox (klik dua kali). Tidak perlu instalasi atau server.

## Menjalankan versi program konsol C++

File C++ yang sama juga bisa dikompilasi sebagai program biasa:

```bash
g++ -O2 -std=c++17 src/faktorial.cpp -o faktorial
./faktorial                  # ukuran input bawaan
./faktorial 11 33 1000       # nilai N sendiri (minimal 11)
```

Hasilnya dicetak sebagai tabel CSV (pemisah titik koma).

## Mengompilasi ulang setelah mengubah C++

Butuh `clang++` dan `wasm-ld` (paket `clang` dan `lld`).

```bash
./build.sh
```

## Deploy

Aplikasi ini berupa file statis, jadi bisa di-hosting gratis tanpa server khusus.

**GitHub Pages**
1. Upload seluruh isi folder ini ke repositori GitHub (publik).
2. Buka Settings → Pages.
3. Pada Source, pilih branch `main` dan folder `/ (root)`, lalu Save.
4. Setelah 1–2 menit, aplikasi tersedia di `https://<username>.github.io/<nama-repo>/`.

**Netlify (tanpa akun GitHub)**
1. Buka https://app.netlify.com/drop
2. Seret folder ini ke halaman tersebut.
3. Netlify langsung memberi tautan publik.

## Sumber data

FIFA Player Stats Database (FIFA23 Official Dataset), berkas `FIFA17_official_data.csv`, Kaggle:
https://www.kaggle.com/datasets/bryanb/fifa-player-stats-database
