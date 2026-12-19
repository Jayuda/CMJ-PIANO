# CMJ-Piano

Aplikasi belajar piano untuk anak. Not balok tampil di layar, mikrofon mendengarkan piano
sungguhan, dan not yang dimainkan dengan benar berubah warna. Jalan di macOS, Windows, Linux,
dan iPad. Dibuat dengan Tauri v2 (Rust) dan Svelte 5.

## Menu

- **Latihan**: 8 unit, 44 pelajaran, dari mencari C tengah sampai akor, tangga nada minor,
  baca not acak (kunci G dan F), dan tema Fur Elise. Pelajaran berikutnya terbuka setelah
  pelajaran sebelumnya mendapat minimal 1 bintang.
- **Lagu**: 15 lagu bawaan (lagu anak Inggris, lagu rakyat, Beethoven), mode *Tunggu aku*
  (lagu menunggu anak) dan *Ikuti ketukan* (dengan pengatur kecepatan). Orang tua bisa
  **menambah lagu sendiri dengan not angka** (tombol *Tambah lagu*).
- **Permainan**: 10 game: Balap Mobil, Roket Angkasa, Kereta Lagu, Sungai Buah,
  Penyelam Laut, Kebun Bunga, Pemadam Akor, Dino Lompat, Burung Beo (dengar lalu tirukan),
  dan Balon Not. Paranada selalu tampil di atas game.

Tidak ada kondisi kalah. Bintang: 3 untuk akurasi 90% ke atas, 2 untuk 70% ke atas, lainnya 1.
Bintang membuka topi untuk maskot.

## Input not

Tiga sumber dianggap sama:

1. **Mikrofon** (ditangkap di Rust dengan `cpal`, bukan di webview).
2. **Piano di layar** (sentuh atau klik).
3. **Keyboard komputer**: `A W S E D F T G Y H U J K O L P ;` = C sampai E di atasnya,
   `Z` / `X` menggeser oktaf.

Saat aplikasi memutar contoh atau suara pemandu bicara, mikrofon dibisukan sebentar supaya
suaranya tidak terbaca sebagai not. Bunyi umpan balik saat bermain sengaja berupa derau
(bukan nada).

Pengaturan mikrofon: pilih perangkat, atur kepekaan (*Seberapa pelan not boleh dimainkan*),
dan *Cek oktaf juga* (mati: not yang benar di oktaf mana pun dihitung, cocok untuk keyboard kecil).

## Format not angka (Tambah lagu)

| Tulis | Arti |
| --- | --- |
| `1`-`7` | do re mi fa sol la si |
| `0` | diam satu ketuk |
| `1'` / `5,` | satu oktaf lebih tinggi / lebih rendah (`''` dua oktaf) |
| `#4` / `b7` | dinaikkan / diturunkan setengah |
| `.` atau `-` | not sebelumnya ditahan satu ketuk lagi |
| `53` | angka yang ditulis rapat berbagi satu ketuk (dua not seperdelapan) |
| `\|` | garis birama |

Pilih juga nada untuk "1" (do), ketukan (2/4, 3/4, 4/4, 6/8), dan kecepatan. Contoh
(Twinkle, do = C): `1 1 5 5 | 6 6 5 . | 4 4 3 3 | 2 2 1 . |`

Lirik opsional, satu suku kata per not, dipisah spasi; `_` melewati satu not.

Lagu anak Indonesia (Balonku, Pelangi, Cicak di Dinding, dan lainnya) **tidak** dimasukkan
sebagai lagu bawaan karena melodinya harus dicek dulu dari partitur yang benar. Masukkan lewat
*Tambah lagu*. Urusan hak cipta lagu populer sebelum rilis publik tetap perlu dicek.

## Pengembangan

Kebutuhan: Node 22, Rust stable, Tauri CLI (`npm i` memasang `@tauri-apps/cli`).
Linux juga butuh `libwebkit2gtk-4.1-dev libasound2-dev` (lihat workflow CI).

```sh
npm install
npm run tauri dev        # aplikasi desktop dengan mikrofon
npm run dev              # hanya UI di browser (tanpa mikrofon, pakai piano layar/keyboard)

npm test                 # vitest: teori musik, parser, isi lagu/pelajaran, mesin main, penjaga glyph
npm run check            # svelte-check
cargo test --manifest-path src-tauri/Cargo.toml   # DSP: pitch, onset, akor dengan nada piano sintetis
```

### iPad

```sh
npm run tauri ios init   # sekali; Info.ios.plist (izin mikrofon, lanskap) ikut digabung
npm run tauri ios dev
```

Sesi audio iOS (`AVAudioSession` playAndRecord + mode Measurement) diatur di
`src-tauri/src/audio/ios_session.rs`. Bagian ini belum pernah dikompilasi untuk iOS.

### Rilis

`./build.sh` menaikkan versi (patch +1), membuat build production iOS dan Android, lalu
meng-upload ke App Store Connect dan Google Play. Kredensial diisi di `.env` (contoh:
`.env.example`); `./build.sh --dry-run` memeriksa kesiapan tanpa mengubah apa pun, dan
`./build.sh --help` menampilkan semua opsi.

Workflow `.github/workflows/build.yml` menjalankan tes lalu membuat paket tanpa tanda tangan
untuk Linux, Windows, dan macOS. Sertifikat Apple, kata sandi notarisasi, dan kunci updater
disimpan di GitHub Actions secrets, **jangan** di `.env` atau file konfigurasi yang di-commit.

## Struktur

```
src-tauri/src/audio/   capture (cpal), pitch (McLeod), onset (not baru vs not berdengung),
                       chord (Goertzel), ios_session
src-tauri/src/         commands.rs, state.rs (progres di app data dir)
src/lib/music/         theory, score (huruf + not angka), curriculum, songs, glyphs (Bravura)
src/lib/play/          session (penilaian), player (jam, demo)
src/lib/input/         noteInput (mic + layar + keyboard)
src/lib/games/         daftar game
src/components/        layar, Staff (paranada SVG), PianoKeys, scenes/
```

## Cara kerja deteksi

Audio diturunkan ke sekitar 16 kHz, lalu tiap 16 ms pitch dicari dengan metode McLeod.
Not baru dikenali dari lonjakan energi atau "kecerahan". Saat not lama masih berdengung,
not lama itu disaring (comb filter) dulu, lalu harmonik sisanya dibandingkan untuk memutuskan
apakah ini not yang diulang, satu oktaf di atas, atau not baru. Akor dicek dengan Goertzel
hanya untuk nada yang diminta. Ambang derau menyesuaikan ruangan.

Semua ini baru diuji dengan nada piano sintetis. Perlu dicoba dengan piano sungguhan.

## Lisensi pihak ketiga

- Font musik **Bravura** (SIL Open Font License), lihat `assets/licenses/Bravura-OFL.txt`.
  Bentuk glyph diekstrak menjadi path SVG (`npm run glyphs`), jadi font tidak dimuat saat jalan.
