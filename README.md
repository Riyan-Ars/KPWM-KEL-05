# FIREGUARD

Aplikasi pemantauan titik api, kualitas udara, cuaca, dan peringatan dini untuk wilayah Indonesia. Dibangun menggunakan React Native (Expo) untuk Android, iOS, dan Web, serta API gateway berbasis Express dan TypeScript.

## Struktur Proyek

```text
FIREGUARD/
├── backend/    # Express + TypeScript API gateway & static web hosting
└── mobile/     # Expo (React Native + TypeScript) client app
```

- **`backend/`** — Mengambil dan menormalkan data titik api dari NASA FIRMS, kualitas udara serta cuaca dari Open-Meteo, lalu menyajikan endpoint peringatan dan rekomendasi.
- **`mobile/`** — Antarmuka lintas platform (Android, iOS, Web) dengan peta interaktif Leaflet, tema terang/gelap, dan dukungan bahasa Indonesia/Inggris.

## Prasyarat

- Node.js 18+ dan npm
- Expo Go di perangkat fisik, Android Emulator / iOS Simulator, atau browser modern
- `NASA_FIRMS_MAP_KEY` (opsional; bisa didapatkan gratis dari NASA FIRMS. Jika kosong, backend menggunakan dataset snapshot lokal untuk keperluan pengembangan)

## Menjalankan Secara Lokal

1. **Pasang dependensi**

   ```powershell
   cd backend
   npm install

   cd ..\mobile
   npm install
   ```

2. **Konfigurasi environment backend**

   Salin `backend/.env.example` menjadi `backend/.env`, lalu sesuaikan nilainya (terutama `NASA_FIRMS_MAP_KEY` jika ingin mengambil data satelit langsung).

3. **Jalankan aplikasi**

   ```powershell
   cd mobile
   npx expo start
   ```

   API gateway di `backend/` otomatis berjalan di dalam dev server Expo (dikonfigurasi melalui `mobile/metro.config.js`), sehingga backend tidak perlu dijalankan secara terpisah saat pengembangan:

   - **Web:** tekan `w` atau buka `http://localhost:8081`
   - **Perangkat fisik (Expo Go):** pindai QR code; API otomatis mengarah ke `http://<IP_PC>:8081/api/v1`
   - **Android Emulator:** tekan `a`

   Untuk mengarahkan aplikasi ke server API lain, set environment variable `EXPO_PUBLIC_API_URL` pada `mobile/`.

## Variabel Environment (`backend/.env`)

| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | `3000` | Port server Express saat dijalankan terpisah |
| `NODE_ENV` | `development` | Mode runtime (`development` / `production`) |
| `API_PREFIX` | `/api/v1` | Prefix rute API |
| `ALLOWED_ORIGINS` | `*` | Daftar origin CORS (pisahkan dengan koma) |
| `NASA_FIRMS_MAP_KEY` | — | API key untuk data satelit NASA FIRMS VIIRS/MODIS |
| `HOTSPOT_CACHE_TTL_SECONDS` | `300` | Durasi cache data titik api (detik) |
| `AIR_QUALITY_CACHE_TTL_SECONDS` | `600` | Durasi cache data kualitas udara (detik) |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Jendela waktu rate limiter (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | Batas maksimal request per jendela waktu |

## Endpoint API

Semua endpoint berada di bawah prefix `/api/v1`:

| Method | Path | Deskripsi |
|---|---|---|
| `GET` | `/health` | Status kesehatan layanan gateway |
| `GET` | `/hotspots` | Daftar titik api aktif berdasarkan koordinat dan radius |
| `GET` | `/air-quality` | Data US EPA AQI, PM2.5, polutan, dan prakiraan per jam |
| `GET` | `/weather` | Suhu, kelembapan, serta kecepatan dan arah angin |
| `GET` | `/alerts` | Peringatan titik api dan kualitas udara di area pantau |
| `GET` | `/recommendations` | Rekomendasi tindakan berdasarkan kondisi lingkungan terkini |

## Pengujian dan Pemeriksaan Tipe

```powershell
# Mobile
cd mobile
npx tsc --noEmit
npm test

# Backend
cd backend
npx tsc --noEmit
npm test
```

## Build dan Deployment

Web app dan API gateway dapat di-deploy dalam satu paket melalui folder `backend/`:

```powershell
cd backend
npm run build:web   # Export Expo web ke backend/public dan injeksi konfigurasi PWA
npm run build       # Kompilasi TypeScript backend ke backend/dist
npm start           # Jalankan server produksi
```

Untuk deployment ke Vercel, arahkan root deployment ke folder `backend/` (menggunakan konfigurasi `backend/vercel.json`) dan atur `NASA_FIRMS_MAP_KEY` pada environment variable proyek.

## Sumber Data

- **Titik Api:** NASA FIRMS (VIIRS NOAA-20 / NOAA-21 / Suomi-NPP & MODIS NRT)
- **Kualitas Udara & Cuaca:** Open-Meteo (ECMWF CAMS & GFS)
- **Peta Dasar:** OpenStreetMap & Leaflet
