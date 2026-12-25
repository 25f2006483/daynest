# Daynest

Daynest is a personal life planner that brings everyday planning, journaling, studying, habit tracking, and personal goals together in one place.

Designed with a clean and intuitive interface, it helps users organize their routines, track progress, and manage different aspects of daily life.

**Live Website:** https://daynest-phi.vercel.app/

## Features

- Dashboard for daily tasks and progress.
- Calendar for managing schedules and events.
- Diary and memories for personal journaling.
- Study planner for organizing academic work.
- Habit and wellness tracking.
- Goal management and vision boards.
- Quick Add for capturing tasks and ideas.
- User authentication with email and Google sign-in.
- Responsive design with light and dark themes.

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Styling:** Tailwind CSS, shadcn/ui
- **Backend & Database:** Supabase
- **Authentication:** Supabase Auth, Google OAuth
- **Charts:** Recharts
- **Deployment:** Vercel
- **Version Control:** Git and GitHub

## Local Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/25f2006483/daynest.git
   cd daynest
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env.local` file in the project root:

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```

4. Configure your Supabase project and database using `supabase-setup.sql`.

5. Start the development server:

   ```bash
   npm run dev
   ```

## Deployment

Daynest is deployed using Vercel, with Supabase handling authentication and database services.

---

Developed as a personal project.
