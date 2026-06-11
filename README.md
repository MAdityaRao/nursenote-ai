# NurseNote AI 🏥

> AI-powered clinical documentation for nurses — structured notes in seconds, not minutes.

---

## What is NurseNote AI?

NurseNote AI is a web application that helps nurses create accurate, structured clinical notes using voice or text input. Instead of manually typing lengthy SOAP, SBAR, Assessment, or Discharge notes, a nurse speaks or types a brief summary and the AI generates a fully formatted, professional clinical note instantly.

It is designed for busy ward environments where documentation time directly competes with patient care time.

---

## Why It Exists

Nursing documentation is one of the most time-consuming parts of clinical work. Studies consistently show nurses spend 25–35% of their shift on paperwork. Poor documentation also leads to miscommunication between care teams, missed handovers, and medico-legal risk.

NurseNote AI solves this by:

- Turning a 30-second voice memo into a complete structured note
- Standardising note format across all staff (SOAP / SBAR / Assessment / Discharge)
- Keeping all patient records in one place, linked to the right nurse and patient
- Reducing cognitive load at the end of a long shift

---

## Features

| Feature | Description |
|---|---|
| 🎤 Voice Input | Record a voice note; the app transcribes and structures it automatically |
| ⌨️ Text Input | Type a brief summary and generate a formatted note |
| 📋 Note Types | SOAP, SBAR, Assessment, Discharge — selectable per note |
| 👩‍⚕️ Nurse Management | Staff directory with ward assignment and active patient count |
| 🛏️ Patient Management | Admit patients, assign to nurses, track active vs discharged |
| 📊 Dashboard | Live stats — total notes, today's notes, SOAP/SBAR breakdown, recent activity |
| 🔍 Notes History | Browse all notes with filter by type, status, and date |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 14](https://nextjs.org) (App Router, Server Components) |
| Language | TypeScript |
| Styling | Tailwind CSS + custom CSS variables |
| Database | [Neon](https://neon.tech) — serverless PostgreSQL |
| DB Client | `@neondatabase/serverless` (neon tagged template SQL) |
| AI — Transcription | Whisper-compatible `/api/transcribe` endpoint |
| AI — Note Generation | `/api/generate-note` — LLM prompt → structured clinical note |
| Icons | [Lucide React](https://lucide.dev) |
| Hosting | Vercel (recommended) |

---

## Database Schema

```
nurses
  id uuid PK
  name varchar
  employee_id varchar UNIQUE
  ward varchar
  created_at timestamptz

patients
  id uuid PK
  name varchar
  patient_identifier varchar UNIQUE   -- MRN
  ward varchar
  bed_number varchar
  attending_physician varchar
  nurse_id uuid FK → nurses.id
  is_discharged boolean
  discharged_at timestamptz
  created_at timestamptz

nursing_notes
  id uuid PK
  patient_id uuid FK → patients.id
  note_type varchar                   -- SOAP | SBAR | ASSESSMENT | DISCHARGE
  raw_input text                      -- original voice/text input
  generated_note text                 -- AI-structured output
  voice_input boolean
  status varchar                      -- draft | final
  created_at timestamptz
  updated_at timestamptz
```

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/your-username/nursenote-ai.git
cd nursenote-ai
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host/dbname
```

Get your connection string from [console.neon.tech](https://console.neon.tech).

### 3. Initialise the database

Start the dev server, then visit this URL once in your browser:

```
http://localhost:3000/api/init-db
```

This creates all three tables (`nurses`, `patients`, `nursing_notes`).

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
nursenote-ai/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── nurses/page.tsx       # Nurse directory
│   ├── patients/page.tsx     # Patient list (active + discharged)
│   ├── notes/page.tsx        # All notes history
│   ├── new-note/page.tsx     # Create note (voice or text)
│   ├── admit/page.tsx        # Admit a new patient
│   └── api/
│       ├── init-db/          # One-time table setup
│       ├── nurses/           # GET all nurses, POST new nurse
│       ├── patients/         # GET by nurse, POST admit, PATCH discharge
│       ├── notes/            # GET notes, GET/PATCH by id
│       ├── transcribe/       # POST audio → text
│       └── generate-note/    # POST raw input → structured note
├── components/
│   └── Sidebar.tsx           # Navigation sidebar
└── lib/
    └── db.ts                 # Neon DB connection
```

---

## API Reference

### Nurses

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/nurses` | List all nurses |
| POST | `/api/nurses` | Add a nurse `{ name, employeeId, ward }` |

### Patients

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/patients?nurse_id=` | List active patients for a nurse |
| POST | `/api/patients` | Admit a patient |
| PATCH | `/api/patients` | Discharge a patient `{ patientId, isdischarged }` |

### Notes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notes` | List all notes |
| GET | `/api/notes/[id]` | Get a single note |
| PATCH | `/api/notes/[id]` | Update a note |

### AI

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/transcribe` | Audio file → transcribed text |
| POST | `/api/generate-note` | Raw text + note type → structured clinical note |

---

## Deployment

### Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Set `DATABASE_URL` in your Vercel project environment variables, then redeploy.

After first deploy, visit `https://your-app.vercel.app/api/init-db` once to initialise the production database.

---

## Roadmap

- [ ] Authentication — nurse login with session management
- [ ] PDF export of individual notes
- [ ] Note search and full-text filtering
- [ ] Handover report generation (shift summary across all patients)
- [ ] Multi-hospital / multi-ward support
- [ ] Audit trail — track who created and edited each note

---

## License

MIT — free to use, modify, and deploy.

---

Built with Next.js, Neon, and a genuine belief that nurses deserve better tools.