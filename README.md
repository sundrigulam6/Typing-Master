# Typing Master

Multi-language touch typing practice platform supporting 12 languages (including full RTL layout mirroring for Urdu and Arabic), 10 structured rounds, 150 progressive levels per language, streaks, badges, leaderboards, PDF certificates, teacher classrooms, and admin analytics.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables for Supabase:
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous public key
   - `VITE_SITE_URL`: Public application URL for OAuth redirects
3. Run development server:
   ```bash
   npm run dev
   ```
4. Build static bundle (`dist/`) for Cloudflare Pages:
   ```bash
   npm run build
   ```
