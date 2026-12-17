// =====================================================================
// Tugas Besar Analisis Kompleksitas Algoritma
// Menghitung banyaknya kemungkinan susunan formasi: 11 posisi yang diisi
// dari N pemain yang tersedia, dengan algoritma faktorial ITERATIF dan
// REKURSIF.
//
//     P(N, 11) = N! / (N - 11)!
//
// Posisi pertama dapat diisi N pemain, posisi kedua N - 1 pemain, dan
// seterusnya sampai posisi ke-11. Dengan N = 11 hasilnya 11!.
//
// Cara menghitung (sama untuk kedua algoritma, berbeda alurnya):
//   1) hitung N! dengan algoritma faktorial (iteratif atau rekursif);
//   2) bagi hasilnya dengan (N - 11)! = 2 x 3 x ... x (N - 11), yaitu
//      membagi berturut-turut dengan 2, 3, ..., N - 11. Setiap pembagian
//      bersisa nol karena N! selalu habis dibagi faktor-faktor tersebut.
//
// Hasil sangat besar (40.000! punya 166.714 digit), jadi disimpan sebagai
// bilangan besar: array "limb" berbasis 10^9, tiap elemen menyimpan
// 9 digit desimal, dari digit paling belakang.
//
// File yang sama dipakai dengan dua cara:
//   1) Dikompilasi ke WebAssembly untuk aplikasi web (lihat build.sh):
//      clang++ --target=wasm32 -O2 -nostdlib -fno-exceptions -fno-rtti
//              -Wl,--no-entry -o faktorial.wasm faktorial.cpp
//   2) Dikompilasi sebagai program konsol biasa:
//      g++ -O2 -std=c++17 faktorial.cpp -o faktorial
//      ./faktorial                 (uji P(N, 11) untuk ukuran bawaan)
//      ./faktorial 11 28 1000      (uji P(N, 11) untuk ukuran sendiri)
// =====================================================================

typedef unsigned int u32;
typedef unsigned long long u64;

static const u32 BASIS = 1000000000u;  // 10^9
static const int MAKS_LIMB = 20000;     // cukup untuk N sampai 40.000
static const u32 POSISI = 11;           // jumlah posisi dalam satu formasi

static u32 hasil[MAKS_LIMB];            // bilangan hasil
static int panjang = 0;                 // banyak limb yang terpakai

// hasil = 1
static void setSatu() {
    hasil[0] = 1;
    panjang = 1;
}

// hasil = hasil * k  (k bilangan kecil). Biayanya sebanding dengan
// panjang bilangan hasil, jadi makin besar hasil, makin mahal.
// noinline: supaya bingkai fungsi rekursif tetap kecil dan sama untuk
// kedua algoritma (fungsi ini dipanggil, bukan disalin ke pemanggil).
__attribute__((noinline))
static void kaliKecil(u32 k) {
    u64 sisa = 0;
    for (int i = 0; i < panjang; i++) {
        u64 x = (u64)hasil[i] * k + sisa;
        hasil[i] = (u32)(x % BASIS);
        sisa = x / BASIS;
    }
    while (sisa > 0) {
        hasil[panjang++] = (u32)(sisa % BASIS);
        sisa /= BASIS;
    }
}

// hasil = hasil / k  (k bilangan kecil, pembagian selalu habis di sini).
// Dikerjakan dari limb paling depan, seperti pembagian bersusun.
__attribute__((noinline))
static void bagiKecil(u32 k) {
    u64 sisa = 0;
    for (int i = panjang - 1; i >= 0; i--) {
        u64 x = sisa * BASIS + hasil[i];
        u64 q = x / k;
        hasil[i] = (u32)q;
        sisa = x - q * k;
    }
    while (panjang > 1 && hasil[panjang - 1] == 0) panjang--;
}

// ---------------------------------------------------------------------
// ALGORITMA 1: ITERATIF
// N! dengan perulangan, lalu dibagi (N - 11)! dengan perulangan.
// Perkalian N - 1 kali, pembagian N - 12 kali -> Theta(N).
// Memori tambahan Theta(1).
// ---------------------------------------------------------------------
void faktorialIteratif(u32 n) {
    setSatu();
    for (u32 i = 2; i <= n; i++) {
        kaliKecil(i);                   // hasil = 1 x 2 x ... x n
    }
}
void bagiFaktorialIteratif(u32 m) {
    for (u32 i = 2; i <= m; i++) {
        bagiKecil(i);                   // hasil = hasil / (2 x 3 x ... x m)
    }
}
void susunanIteratif(u32 n, u32 k) {
    faktorialIteratif(n);               // N!
    bagiFaktorialIteratif(n - k);       // dibagi (N - k)!
}

// ---------------------------------------------------------------------
// ALGORITMA 2: REKURSIF
// n! = n x (n - 1)!,  1! = 0! = 1
// T(N) = T(N - 1) + 1 -> Theta(N), ditambah pembagian rekursif Theta(N).
// Memori tambahan Theta(N) untuk call stack (kedalaman rekursi N).
// ---------------------------------------------------------------------
__attribute__((noinline))
void faktorialRekursif(u32 n) {
    if (n <= 1) {                       // kasus dasar: 0! = 1! = 1
        setSatu();
        return;
    }
    faktorialRekursif(n - 1);           // hitung (n - 1)! dulu
    kaliKecil(n);                       // lalu kalikan n
}
__attribute__((noinline))
void bagiFaktorialRekursif(u32 m) {
    if (m <= 1) return;                 // kasus dasar: bagi 1! = tidak berubah
    bagiFaktorialRekursif(m - 1);       // bagi (m - 1)! dulu
    bagiKecil(m);                       // lalu bagi m
}
void susunanRekursif(u32 n, u32 k) {
    faktorialRekursif(n);               // N!
    bagiFaktorialRekursif(n - k);       // dibagi (N - k)!
}

// ---------------------------------------------------------------------
// PEMBANDING: cara langsung, tanpa menghitung faktorial penuh
// P(N, k) = (N - k + 1) x ... x (N - 1) x N  -> hanya k perkalian.
// Dipakai untuk memeriksa hasil dan sebagai pembanding efisiensi.
// ---------------------------------------------------------------------
void susunanLangsung(u32 n, u32 k) {
    setSatu();
    u32 mulai = n - k + 1;
    if (mulai < 2) mulai = 2;
    for (u32 i = mulai; i <= n; i++) {
        kaliKecil(i);
    }
}

// Banyak digit desimal pada hasil
int jumlahDigit() {
    int d = 9 * (panjang - 1);
    u32 atas = hasil[panjang - 1];
    do { d++; atas /= 10; } while (atas > 0);
    return d;
}

// Sidik jari hasil, untuk memastikan semua cara menghasilkan
// bilangan yang sama persis
u32 sidikJari() {
    u32 s = 2166136261u;
    for (int i = 0; i < panjang; i++) {
        s = (s ^ hasil[i]) * 16777619u;
    }
    return s;
}

// =====================================================================
// Antarmuka untuk aplikasi web (WebAssembly)
// =====================================================================
#ifdef __wasm__
extern "C" {
__attribute__((export_name("susunanIteratif"))) void wasmSusIt(u32 n, u32 k) { susunanIteratif(n, k); }
__attribute__((export_name("susunanRekursif"))) void wasmSusRk(u32 n, u32 k) { susunanRekursif(n, k); }
__attribute__((export_name("susunanLangsung"))) void wasmSusLg(u32 n, u32 k) { susunanLangsung(n, k); }
__attribute__((export_name("digit")))   int  wasmDigit()   { return jumlahDigit(); }
__attribute__((export_name("sidik")))   u32  wasmSidik()   { return sidikJari(); }
__attribute__((export_name("alamat")))  u32* wasmAlamat()  { return hasil; }    // untuk membaca angka hasil
__attribute__((export_name("panjang"))) int  wasmPanjang() { return panjang; }
}
#else
// =====================================================================
// Program konsol: mengukur running time dan mencetak tabel CSV
// =====================================================================
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <vector>

// Jalankan f(n, 11) berulang minimal 300 ms, kembalikan rata-rata (ms)
template <typename F>
static double ukur(F f, u32 n) {
    using jam = std::chrono::steady_clock;
    f(n, POSISI);  // pemanasan
    long ulang = 0;
    auto mulai = jam::now();
    double lama = 0;
    do {
        f(n, POSISI);
        ulang++;
        lama = std::chrono::duration<double, std::milli>(jam::now() - mulai).count();
    } while (lama < 300.0);
    return lama / ulang;
}

int main(int argc, char** argv) {
    std::vector<u32> ukuran = {11, 18, 20, 23, 28, 33, 50, 100, 250, 500,
                               1000, 2000, 3000, 5000, 7500, 10000, 17560};
    if (argc > 1) {
        ukuran.clear();
        for (int i = 1; i < argc; i++) ukuran.push_back((u32)std::atoi(argv[i]));
    }
    std::printf("n;iteratif_ms;rekursif_ms;langsung_ms;rasio_rek_iter;digit;hasil_sama\n");
    for (u32 n : ukuran) {
        if (n < POSISI || n > 40000) { std::printf("%u;di luar batas 11..40000\n", n); continue; }
        double ti = ukur(susunanIteratif, n);
        u32 si = sidikJari();
        int d = jumlahDigit();
        double tr = ukur(susunanRekursif, n);
        u32 sr = sidikJari();
        double tl = ukur(susunanLangsung, n);
        u32 sl = sidikJari();
        std::printf("%u;%.6f;%.6f;%.6f;%.3f;%d;%s\n", n, ti, tr, tl, tr / ti, d,
                    (si == sr && si == sl) ? "ya" : "TIDAK");
        std::fflush(stdout);
    }
    return 0;
}
#endif
