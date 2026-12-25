# SecondChance

SecondChance is a mobile-friendly web app that helps you decide what to do with an everyday object—**transform, recycle, donate, or safely dispose of it**—and guides you step by step until the job is done.

Show it a photo (or tap **Try a sample object**), confirm what it is, choose whether to give it a new life or throw it away, and follow guided steps with an interactive Q&A chat. Built-in safety rules block DIY projects for hazardous items (batteries, aerosols, gas cylinders, chemicals, medicines, needles, fluorescent bulbs, and electrical appliances), tailor reminders to the user's country, and never store user photos or invent recycling center addresses.

## Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- *(Optional)* A free Pixabay API key from [Pixabay API Docs](https://pixabay.com/api/docs/) for example idea photos (if omitted, the app falls back to icons cleanly)

### Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/alchemisttttt/SecondChance.git
   cd SecondChance
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and add your keys:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_FALLBACK_MODEL=gemini-3.8-flash
   PIXABAY_API_KEY=your_pixabay_api_key
   ```

4. **Start the app**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. **Quick test**
   Click **Try a sample object** on the home screen to test the full flow with an empty glass jam jar, or upload your own photo (please don't include people or personal information).
