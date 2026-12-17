# Perjalanan Chengdu

Offline-first phone web app for a 5-person multi-city China trip (Chengdu, January 2027): the owner edits and publishes snapshots, companions view them.

## Apa ini

Aplikasi web telefon untuk jadual perjalanan kumpulan (5 orang) ke Chengdu dan bandar lain. Pemilik mengedit dan menerbitkan jadual; rakan perjalanan hanya melihatnya. Aplikasi berfungsi tanpa isyarat selepas dibuka sekali.

## Untuk rakan perjalanan

- Buka pautan sekali dengan Wi-Fi sebelum berlepas supaya salinan luar talian disimpan.
- Di China, jadual yang disimpan akan dipaparkan dengan sepanduk "Kemas kini terakhir" jika tiada isyarat.
- Tanda pada senarai semak dan senarai barang disimpan di telefon anda sahaja.

## Untuk pemilik

1. Buka `/edit` pada pautan aplikasi.
2. Masukkan kunci terbitan (publish key).
3. Edit jadual, kemudian tekan **Terbitkan**.
4. Jika penerbitan gagal (salah kunci, tiada isyarat), draf anda tetap disimpan.
5. Jika ada konflik versi, tekan "Guna draf ini atas versi terkini".

## Pasang ke Cloudflare (pemilik, sekali sahaja)

Log masuk:

```bash
npx wrangler login
```

Cipta KV namespace, kemudian letak `id` yang dipaparkan ke dalam `wrangler.jsonc`:

```bash
npx wrangler kv namespace create TRIP
```

Tetapkan kunci terbitan:

```bash
npx wrangler secret put PUBLISH_SECRET
```

Bina dan terbitkan (kali pertama, atau secara manual):

```bash
npm run deploy
```

Terbitan automatik: Worker `chengdu-trip` disambungkan ke repo ini melalui Cloudflare Workers Builds (Settings → Builds). Setiap push ke `main` dibina dengan `npm run build` dan diterbitkan dengan `npx wrangler deploy`, jadi menggabungkan PR terus mengemas kini laman langsung. Data perjalanan (KV) dan kunci terbitan tidak berubah semasa terbitan.

Muat naik data awal (`data/trip.seed.json`):

```bash
SEED_URL=https://<your-worker>.workers.dev PUBLISH_SECRET=... npx tsx scripts/seed.ts
```

Nota: `data/trip.seed.json` ialah jadual sebenar Chengdu 17–24 Jan 2027, ditukar sekali dari spreadsheet itinerari. Nama pengembara masih "Pengembara 1–5" dan kenalan kecemasan masih kosong: kemas kini dalam editor (`/edit`). Data contoh boleh dijana ke `data/trip.sample.json` dengan `npx tsx scripts/write-sample-seed.ts`.

Nota koordinat: ambil longitud/latitud dari Amap (高德, sistem GCJ-02), bukan dari Google Maps. Koordinat dari sumber lain boleh tersasar beberapa ratus meter apabila dibuka di Amap.

## Pembangunan tempatan

Salin `.dev.vars.example` ke `.dev.vars` (fail ini tidak di-commit), kemudian:

```bash
cp .dev.vars.example .dev.vars
```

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

Ujian asap Playwright (bina, jalankan `wrangler dev`, uji mod luar talian). Ujian ini menerbitkan data dengan kunci `dev-secret`, jadi salin `.dev.vars.example` ke `.dev.vars` dahulu:

```bash
cp .dev.vars.example .dev.vars
```

```bash
npm run e2e
```
