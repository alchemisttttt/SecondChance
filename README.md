# SecondChance

SecondChance is a mobile-friendly web app that helps people decide what to do with an everyday object—**transform, recycle, donate, or safely dispose of it**—and guides them step by step until the job is done.

## Features

1. **Home**: One big **Show me your object** button (take a photo with the camera or upload one), a **Try a sample object** button (clean glass jam jar) for quick testing, and a clear privacy notice.
2. **Identify** (`/api/identify`): Uses Gemini vision to name the object, material, and condition. Asks a clarifying question when unsure, asks for a new photo if no clear object is found, and lets users confirm or edit details.
3. **Choose**: Asks for the user's country (since recycling rules differ by place) and lets them choose **Give it a new life** or **Throw it away**.
4. **New Life** (`/api/ideas` + `/api/photo`): Honestly evaluates whether reusing the item is safe and worthwhile. If not, explains why and switches to disposal guidance. Otherwise shows 3 ideas (transform, recycle, or donate) with difficulty, time, materials, and Pixabay example photos (with icon fallback).
5. **Step-by-Step Guide & Chat** (`/api/steps` + `/api/chat`): Shows one step at a time with Back/Next buttons, a progress bar, a per-step Q&A chat box (e.g., substitutions when missing glue), and a completion screen showing what was saved from the trash.
6. **Throw Away** (`/api/dispose`): Gives preparation steps and the right bin or collection point category without inventing addresses. If the object could still be reused, mentions it gently once and respects the user's choice.

## Safety & Privacy Rules

- **No DIY projects** with: batteries, aerosols, gas cylinders, chemicals, medicines, needles, fluorescent bulbs, or electrical appliances. Enforced in both AI prompts and server-side checks across identification, ideas, steps, disposal, and chat.
- **Local rules**: Asks for the user's country and reminds them to check local municipal guidelines.
- **No invented locations**: Never fabricates street addresses, store names, or recycling centers.
- **Photo privacy**: SecondChance does **not** save or store user photos. Photos are resized in browser memory, sent to Google's Gemini API for analysis, and discarded immediately. Google may use submitted data to improve its products (depending on your API tier/terms), so users are asked not to include people or personal information.

## Tech Stack

- **Next.js 16** (App Router, TypeScript) & **Tailwind CSS v4**
- **Google Gemini API** via `@google/genai`
  - Default model: `gemini-3.8-flash`
  - Automatic fallback on rate limits/free-tier errors: `gemini-3.5-flash-lite`
  - Structured JSON output validated server-side with **Zod** (with automatic retry on invalid JSON)
- **Pixabay API** (`/api/photo`) for idea example photos
  - Kept strictly server-side with `PIXABAY_API_KEY`
  - Results are **cached for 24 hours** (in-memory + HTTP `s-maxage=86400`) to follow Pixabay's API terms
  - Images are labeled as examples and credited to Pixabay and the creator
  - Falls back cleanly to a category icon if no key is set or no relevant image is found

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create `.env.local`** by copying `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in your server-only API keys:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.8-flash
   GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
   PIXABAY_API_KEY=your_pixabay_api_key
   ```
   - Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
   - Get a free Pixabay API key from [Pixabay API Docs](https://pixabay.com/api/docs/).

   > Never commit `.env.local` to GitHub. It is already listed in `.gitignore`.

3. **Run the dev server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

   *(Note: `dev` and `build` use `--webpack` for broad compatibility with Windows loopback restrictions.)*

## Deploying on Vercel

1. Push this repository to GitHub (double-check that `.env.local` is **not** in the repo).
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (`gemini-3.8-flash`)
   - `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`)
   - `PIXABAY_API_KEY`
4. Click **Deploy**. Vercel will build and serve SecondChance automatically.
5. Note: If you rotate any API key later, update it in Vercel **Settings → Environment Variables** and redeploy.
