# AlterAi

AlterAi adalah web AI coding assistant open source yang dibangun dengan Express.js, Firebase Firestore, dan Groq API. Dibuat oleh Yamzzdev.

---

## Fitur

- Login dan register akun
- Chat dengan AI (model Llama 4 via Groq)
- Riwayat chat tersimpan per sesi
- Limit chat harian yang dapat dikonfigurasi
- Anti-jailbreak protection
- Rate limiting per IP
- Desain spaceship theme

---

## Tech Stack

- Backend: Express.js (Vercel Serverless)
- Database: Firebase Firestore
- AI: Groq API (Llama 4 Scout)
- Frontend: Vanilla HTML, CSS, JavaScript
- Auth: JWT

---

## Cara Setup

### 1. Clone repo

```
git clone https://github.com/Yamzzdev/Alter-Ai-Public.git
cd alter-ai
npm install
```

### 2. Buat Firebase Project

1. Buka https://console.firebase.google.com
2. Buat project baru
3. Masuk ke Firestore Database, buat database dengan mode Native
4. Pilih region yang sesuai (rekomendasi: asia-southeast2 untuk Indonesia)
5. Buka Project Settings > Service Accounts
6. Klik Generate new private key
7. Rename file yang didownload menjadi serviceAccount.json
8. Letakkan di root folder project

### 3. Dapatkan Groq API Key

1. Buka https://console.groq.com
2. Buat akun atau login
3. Buka API Keys, buat key baru
4. Copy key tersebut

### 4. Konfigurasi

Buka file config.js dan isi nilai berikut:

```js
module.exports = {
  APP_URL: 'https://nama-app-kamu.vercel.app',
  JWT_SECRET: 'isi-dengan-random-string-panjang-minimal-32-karakter',
  GROQ_API_KEY: 'gsk_xxxxxxxxxxxxxxxxxxxxxxxx',
  DAILY_CHAT_LIMIT: 20,
};
```

Untuk JWT_SECRET, gunakan string random yang panjang. Contoh generate:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Deploy ke Vercel

1. Install Vercel CLI: npm install -g vercel
2. Jalankan: vercel
3. Ikuti instruksi di terminal
4. Atau connect repo ke Vercel dashboard di https://vercel.com

### 6. Inisialisasi Firestore

Setelah deploy pertama kali, buka Firebase Console > Firestore > buat collection users dengan satu document dummy agar collection terbentuk. Ini hanya perlu dilakukan sekali.

---

## Struktur Project

```
alter-ai/
├── api/
│   ├── index.js       - Entry point Express
│   ├── auth.js        - Register dan login
│   ├── chat.js        - Kirim pesan, kelola sesi
│   ├── users.js       - Profil user
│   ├── data.js        - Firebase Firestore helper
│   └── middleware.js  - JWT auth middleware
├── public/
│   ├── home.html      - Halaman chat utama
│   ├── login.html     - Halaman login
│   ├── register.html  - Halaman register
│   ├── styles.css     - Global stylesheet
│   └── js/
│       ├── api.js     - API helper
│       ├── home.js    - Logic chat
│       ├── login.js   - Logic login
│       └── register.js - Logic register
├── config.js              - Konfigurasi app
├── serviceAccount.json    - Firebase credential (jangan di-commit)
├── serviceAccount.example.json - Contoh format serviceAccount
├── vercel.json            - Konfigurasi Vercel
└── package.json
```

---

## Konfigurasi Tambahan

### Ganti Model AI

Edit config.js:

```js
DEFAULT_MODEL: 'meta-llama/llama-4-scout-17b-16e-instruct',
```

Model yang tersedia di Groq bisa dicek di https://console.groq.com/docs/models

### Ubah Limit Chat Harian

```js
DAILY_CHAT_LIMIT: 20,
```

---

## Keamanan

- Jangan pernah commit serviceAccount.json ke repository
- Ganti JWT_SECRET dengan string yang benar-benar random dan panjang
- Jangan share config.js jika sudah berisi API key asli

File yang wajib masuk .gitignore sudah dikonfigurasi. Pastikan tidak ada credential yang ikut ter-push ke repository.

---

## Lisensi

MIT License. Bebas digunakan, dimodifikasi, dan didistribusikan dengan tetap mencantumkan credit.

---

Public Code by Yamzzdev
TikTok: @ymzzzoff
