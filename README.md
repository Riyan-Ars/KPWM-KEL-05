# FIREGUARD — React Native (Expo) + Backend

Versi React Native (Expo + TypeScript) dari aplikasi **FIREGUARD** beserta salinan backend gateway-nya.

## Struktur Folder

- `backend/` — Express + TypeScript API gateway (NASA FIRMS hotspots, Open-Meteo air quality & weather, alerts)
- `mobile/` — Aplikasi React Native (Expo SDK 58 + TypeScript)

## Cara Menjalankan (satu perintah)

```powershell
cd D:\FIREGUARD\mobile
npx expo start
```

API gateway (`backend/`) otomatis ikut berjalan di dalam Expo dev server (lihat `mobile/metro.config.js`),
jadi tidak perlu menjalankan backend terpisah:

- Web: buka `http://localhost:8081` (tekan `w`)
- Expo Go (HP): scan QR code; API otomatis di `http://<IP_PC>:8081/api/v1`
- Android Emulator: tekan `a`
- Opsional: set `EXPO_PUBLIC_API_URL` untuk memakai API lain (mis. hosting)

## Hosting (web + API satu deploy)

```powershell
cd D:\FIREGUARD\backend
npm run build:web   # export web ke backend/public
```

Deploy folder `backend` ke Vercel (isi `NASA_FIRMS_MAP_KEY`), atau `npm run build; npm start` di server sendiri.
