# Perjalanan Chengdu

Offline-first phone web app for a 5-person multi-city China trip (Chengdu, January 2027): anyone in the group can edit and publish snapshots.

## Apa ini

Aplikasi web telefon untuk jadual perjalanan kumpulan (5 orang) ke Chengdu dan bandar lain. Sesiapa dalam kumpulan boleh mengedit dan menerbitkan jadual terus dari aplikasi. Aplikasi berfungsi tanpa isyarat selepas dibuka sekali.

## Untuk rakan perjalanan

- Buka pautan sekali dengan Wi-Fi sebelum berlepas supaya salinan luar talian disimpan.
- Di China, jadual yang disimpan akan dipaparkan dengan sepanduk "Kemas kini terakhir" jika tiada isyarat.
- Tanda pada senarai semak dan senarai barang disimpan di telefon anda sahaja.

## Mengedit

1. Tekan **Sunting** di halaman utama (atau buka `/edit`). Tiada kunci diperlukan.
2. Edit jadual, kemudian tekan **Terbitkan**.
3. Jika penerbitan gagal (tiada isyarat), draf anda tetap disimpan di telefon.
4. Jika orang lain menerbitkan dahulu (konflik versi), tekan "Guna draf ini atas versi terkini".

Sesiapa yang ada pautan boleh mengedit, jadi kongsi pautan dengan kumpulan sahaja. Setiap kali jadual diterbitkan, versi sebelumnya disimpan selama 90 hari dalam KV (`history:<versi>`), jadi suntingan yang salah boleh dipulihkan.

## Pasang ke Cloudflare (pemilik, sekali sahaja)

Log masuk:

```bash
npx wrangler login
```

Cipta KV namespace, kemudian letak `id` yang dipaparkan ke dalam `wrangler.jsonc`:

```bash
npx wrangler kv namespace create TRIP
```

Bina dan terbitkan (kali pertama, atau secara manual):

```bash
npm run deploy
```

Terbitan automatik: Worker `chengdu-trip` disambungkan ke repo ini melalui Cloudflare Workers Builds (Settings → Builds). Setiap push ke `main` dibina dengan `npm run build` dan diterbitkan dengan `npx wrangler deploy`, jadi menggabungkan PR terus mengemas kini laman langsung. Data perjalanan (KV) tidak berubah semasa terbitan.

Pratonton PR: cawangan selain `main` dibina dengan arahan Preview `npx wrangler preview` (ditetapkan dalam papan pemuka Cloudflare). Pratonton menggunakan ruang nama KV berasingan (blok `previews` dalam `wrangler.jsonc`), jadi suntingan dalam pratonton tidak menyentuh data perjalanan sebenar. KV pratonton bermula kosong: muat naik data dengan `scripts/seed.ts` menggunakan URL pratonton.

Muat naik data awal (`data/trip.seed.json`):

```bash
SEED_URL=https://<your-worker>.workers.dev npx tsx scripts/seed.ts
```

Nota: `data/trip.seed.json` ialah jadual sebenar Chengdu 17–24 Jan 2027, ditukar sekali dari spreadsheet itinerari. Nama pengembara masih "Pengembara 1–5": kemas kini dalam editor (`/edit`). Halaman Panduan (`/panduan`) memaparkan makanan halal dan tempat menarik Chengdu dari `src/guide/chengdu.ts`, setiap entri dengan pautan sumber dan tarikh. Data contoh boleh dijana ke `data/trip.sample.json` dengan `npx tsx scripts/write-sample-seed.ts`.

Nota koordinat: ambil longitud/latitud dari Amap (高德, sistem GCJ-02), bukan dari Google Maps. Koordinat dari sumber lain boleh tersasar beberapa ratus meter apabila dibuka di Amap.

## Pembangunan tempatan

```bash
npm run build
```

```bash
npx wrangler dev
```

## Ujian

Ujian unit:

```bash
npm test
```

Ujian asap Playwright (bina, jalankan `wrangler dev`, uji mod luar talian):

```bash
npm run e2e
```
