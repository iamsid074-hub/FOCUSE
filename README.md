# FOCUS OS

A calm, Apple-inspired personal productivity and study environment built with Next.js, TypeScript, Tailwind CSS, Web Audio API, Recharts, Supabase, and Gemini AI.

## Features

- **Home Dashboard**: Time-aware greeting, daily study goal progress, streaks, weekly overview, today's tasks, and one-click session launch.
- **Focus Room & Deep Focus Mode**: Timestamp-accurate Pomodoro, Short Focus, Long Focus, Countdown, Stopwatch, and Custom timers persisted across refreshes and background tabs; 7 subtle animated environments, brightness control, keyboard shortcuts, Screen Wake Lock, browser notifications, and gentle Focus Recovery prompts.
- **Ambient Sound Studio**: Real-time Web Audio API synthesis engine with 11 mixable sound channels (Rain, Thunderstorm, Forest, Ocean, Fireplace, White/Brown/Pink Noise, Cafe, Wind, Night), custom preset mixes, master volume, and sleep timer. Supports optional recorded `.mp3` assets in `public/audio/`.
- **Task Management**: Priorities, subjects, deadlines, recurring tasks, estimated vs. actual tracked focus time, search/filters, and daily target configuration.
- **Notes & Quick Capture**: Autosaved Markdown notes with tags, pinning, task linking, and global `Cmd/Ctrl + J` Quick Capture.
- **Productivity Analytics & Study Calendar**: Real-record metrics, 5 visualizations (weekly bars, 30-day trend, subject distribution, duration distribution, 12-week heatmap), distraction insights, and interactive monthly/weekly calendar.
- **Gamification & Achievements**: Genuine XP, levels, daily/weekly streaks, personal records, weekly challenges, and milestone badges.
- **AI Study Assistant**: Secure server-side Gemini integration (`/api/ai/assistant`) for coaching, Goal → Task breakdown, interactive practice quizzes, and study material summarization.
- **Authentication & Cloud Sync**: Optional Supabase Auth + PostgreSQL with Row-Level Security (`supabase/schema.sql`), plus full offline-first browser persistence when Supabase is unconfigured.

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run locally (works immediately in Local Workspace mode)**:
   ```bash
   npm run dev
   ```

3. **Optional — Enable Supabase Cloud Sync & Auth**:
   - Create a project at [supabase.com](https://supabase.com).
   - Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
   - Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

4. **Optional — Enable Gemini AI Study Assistant**:
   - Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) to `.env.local`.
