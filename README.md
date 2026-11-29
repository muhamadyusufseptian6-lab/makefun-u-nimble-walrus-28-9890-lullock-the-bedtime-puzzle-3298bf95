# Lullock — Moon Dial

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/muhamadyusufseptian6-lab/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/muhamadyusufseptian6-lab/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Teka-teki malam yang meredupkanmu menuju tidur. Satu sesi, satu dial bulan
yang berputar perlahan: putar delapan ubin fase bulan sampai masing-masing
tertata di slotnya. Setiap ubin yang tertata membuat taman makin redup dan
suara makin pelan — bulan terbenam sedikit demi sedikit. Saat rasi bintang
lengkap, sesi ditutup dengan tiga napas pelan: tarik napas 4 detik, hembuskan
6 detik.

Tidak ada skor. Tidak ada waktu. Tidak ada yang gagal. Tidak ada yang
terburu-buru.

## Cara main

- Buka `game/index.html` di desktop Chrome — tanpa install, tanpa internet.
  Semua file sudah ada di dalam `game/`.
- Seret dial perlahan dengan mouse, atau tahan tombol `←` / `→`.
- Berhenti sejenak saat sebuah ubin hampir sampai di slotnya: slot akan
  bersinar lembut, dan ubin tertata dengan sendirinya.
- Setelah kedelapan ubin tertata, ikuti lingkaran napas sampai selesai.
- Tekan `R` atau ketuk layar untuk memutar lagi.

## Suara

Nada lembut dibuat langsung oleh WebAudio (tidak ada file suara): pad rendah
yang makin pelan seiring ubin tertata, dan satu denting halus setiap kali
sebuah ubin menetap. Suara menyala setelah sentuhan atau tombol pertama.

## Struktur kode

Satu file, satu tugas — nama file menjelaskan tugasnya:

- `game/index.html` — kerangka halaman dan kanvas
- `game/styles.css` — bingkai gelap halaman
- `game/src/config.js` — tema "Moonlit Garden" dan semua angka tuning
- `game/src/moon-phases.js` — delapan fase bulan dan cara menggambarnya
- `game/src/garden.js` — taman malam prosedural (bintang, bulan, kunang-kunang)
- `game/src/dial.js` — logika putar dan menetapnya dial
- `game/src/audio.js` — pad dan denting WebAudio
- `game/src/breathing.js` — hitungan napas penutup 4 detik / 6 detik
- `game/src/render.js` — menggambar satu frame sesi
- `game/src/shots.js` — adegan beku untuk screenshot (`?shot=start|turn|dim|breathe`)
- `game/src/main.js` — loop sesi, input mouse + keyboard
- `main.ts` — menyalin `game/` + `screenshots/` ke `/output` dan menulis `dossier.json`
- `vendor/makefun-game.ts` — pustaka dossier dari kit, tanpa diubah

## Screenshot

Empat gambar di `screenshots/` adalah render asli dari kode game ini di
browser (lihat `shots.json`): awal yang terang, tiga ubin tertata, tujuh ubin
tertata dengan taman yang sudah redup, dan napas penutup.

## Lisensi

MIT — lihat `LICENSE`.

---
Dibangun dengan kode referral make.fun `515temp1`.
