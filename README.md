# NurseNote AI

AI-powered nursing documentation. Voice or text input → structured clinical note in seconds.

## Stack
- Next.js 14 (App Router, TypeScript)
- Groq API (llama-3.3-70b-versatile) — note generation
- Sarvam AI (saarika:v2) — speech-to-text
- NeonDB (serverless PostgreSQL) — 2 tables only

## Setup

```bash
npm install
```

Edit `.env.local` and fill in your 3 API keys:
- `DATABASE_URL` — from https://console.neon.tech
- `SARVAM_API_KEY` — from https://console.sarvam.ai
- `GROQ_API_KEY` — from https://console.groq.com

```bash
npm run dev
```

Then call once to init DB:
```bash
curl -X POST http://localhost:3000/api/init-db
```

## Deploy to Vercel
```bash
npx vercel deploy
```
Add all 3 env vars in Vercel dashboard, then call `/api/init-db` once on your prod URL.
