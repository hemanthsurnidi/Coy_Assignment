# Coy — Discover Tab (Full-Stack Assignment)

A standalone, mobile-first, swipe-based people discovery web application built for the **Coy** full-stack engineering assignment. It demonstrates a complete **Discover** experience (profile swiping, mutual matching, persistent storage, and strict incoming-like privacy) alongside an intentionally blank **Home** navigation tab.

---

## 1. Project Overview

Coy's core product principle is **privacy-first mutual discovery**: users should never discover who has secretly liked them unless the interest is mutual. This application implements that guarantee end-to-end across the SQLite database, backend service layer, Next.js API routes, and React frontend.

## 2. Application Features

- **Main Navigation (`Home` & `Discover`)**:
  - **Home**: Intentionally blank to demonstrate the top-level navigation shell.
  - **Discover**: Houses both the **Discover** swipe deck and the **Matches** view.
- **Swipe-Based Discovery**:
  - Displays **one active profile card at a time** with photo, name, age, city/college, bio, and interests.
  - **Mobile & Pointer Drag Gestures**: Smooth touch/mouse drag following the user's finger with proportional rotation, `LIKE` / `PASS` visual stamps, spring-back cancellation, and threshold-based exit animations.
  - **Desktop Controls**: Tactile **Pass** (`X`) and **Like** (`♥`) buttons plus `←` / `→` keyboard shortcuts.
  - **Duplicate-Swipe Prevention**: In-flight request locking on the client and `UNIQUE` constraint + transactional checks on the backend.
- **Mutual Matching & "It's a match!" Modal**:
  - A match is created **only** when a seeded profile has already liked the user (`has_liked_current_user = 1`) **and** the user swipes right (`like`) on that profile.
  - Immediately displays a celebratory **"It's a match!"** modal with actions to **View Matches** or **Keep Discovering**.
- **Persistent Storage**:
  - Uses SQLite (`node:sqlite`) to persist profiles, swipes, and mutual matches across page reloads, tab switches, and server restarts.
- **Empty, Loading & Error States**:
  - Clean loading skeletons, retryable error states, automatic SVG avatar fallback for missing/offline images, and an attractive *"You're all caught up!"* empty state.

## 3. Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Next.js Route Handlers (`GET /feed`, `POST /swipe`, `GET /matches`) + Service Layer
- **Database**: SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`)
- **Testing**: Vitest, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event`

## 4. Project Folder Structure

```text
├── src/
│   ├── app/
│   │   ├── feed/route.ts             # GET /feed endpoint
│   │   ├── matches/route.ts          # GET /matches endpoint
│   │   ├── swipe/route.ts            # POST /swipe endpoint
│   │   ├── globals.css               # Tailwind CSS & card/modal animations
│   │   ├── layout.tsx                # Root HTML layout & metadata
│   │   └── page.tsx                  # Entry page rendering AppShell
│   ├── components/
│   │   ├── AppShell.tsx              # Home (blank) & Discover navigation shell
│   │   ├── DiscoverExperience.tsx    # Feed/Matches orchestration & swipe state
│   │   ├── MatchesView.tsx           # Mutual matches grid & empty/error states
│   │   ├── MatchModal.tsx            # "It's a match!" celebration modal
│   │   ├── ProfilePhoto.tsx          # Profile image with SVG initials fallback
│   │   └── SwipeCard.tsx             # Draggable profile card with LIKE/PASS stamps
│   ├── lib/
│   │   ├── db.ts                     # SQLite schema initialization & idempotent seeding
│   │   └── seed.ts                   # 32 diverse seeded mock profiles
│   ├── services/
│   │   └── discoverService.ts        # Business logic, transactions & privacy rules
│   ├── types/
│   │   └── profile.ts                # Shared TypeScript interfaces
│   └── __tests__/
│       ├── apiRoutes.test.ts         # API route handler integration tests
│       ├── AppShell.test.tsx         # Frontend UI & interaction tests
│       └── discoverService.test.ts   # Service, matching, privacy & persistence tests
├── data/                             # Auto-created local SQLite database (gitignored)
├── next.config.ts
├── vitest.config.mts
└── package.json
```

## 5. Installation Instructions

### Prerequisites

- **Node.js `>= 22.12.0`** (tested on **Node.js `v24.16.0`** — required for built-in `node:sqlite`)
- **npm**

### Setup

```bash
git clone https://github.com/hemanthsurnidi/Coy_Assignment.git
cd Coy_Assignment
npm install
```

## 6. Environment Setup

No external API keys, authentication secrets, or `.env` files are required.

Optional environment variable:
- `COY_DB_PATH`: Custom path for the SQLite database file. Defaults to `<project-root>/data/coy.db`.

## 7. Database Initialization Instructions

The SQLite database and tables (`profiles`, `swipes`, `matches`) are **automatically initialized** on the first API request via `getDb()` in `src/lib/db.ts`. No manual migration step is needed.

To reset your local database back to a fresh unswiped state, stop the server and delete the `data/` directory:

```bash
rm -rf data/
```

## 8. Seeding Mock Profiles

32 realistic mock profiles (`profile_001` – `profile_032`) are defined in `src/lib/seed.ts` and seeded automatically on database initialization using `INSERT OR IGNORE INTO profiles ...`.

- Re-running the server will **never** duplicate profiles or overwrite existing swipes/matches.
- A subset of seeded profiles have `has_liked_current_user = 1` stored privately in SQLite so mutual matches can be demonstrated immediately.

## 9. Development Server & 10. Startup Commands

Both the frontend and backend are served together by Next.js:

```bash
# Start development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server
npm run start
```

> **Windows PowerShell note**: If PowerShell blocks `npm.ps1` due to execution policy, run `npm.cmd run dev` instead.

## 11. API Documentation

### `GET /feed`

Returns all profiles the logged-in user has not yet swiped on. Never includes private incoming-like fields.

**Response (`200 OK`)**:
```json
{
  "profiles": [
    {
      "id": "profile_001",
      "name": "Aarav",
      "age": 22,
      "photo": "https://randomuser.me/api/portraits/men/32.jpg",
      "bio": "Specialty coffee nerd, weekend trail runner, and late-night sci-fi movie buff.",
      "cityOrCollege": "Hyderabad",
      "interests": ["Coffee", "Cricket", "Sci-Fi", "Running"]
    }
  ]
}
```

### `POST /swipe`

Records a `like` or `pass` swipe in a SQLite transaction and checks for a mutual match.

**Request Body**:
```json
{
  "profileId": "profile_001",
  "direction": "like"
}
```

**Non-Match Response (`200 OK`)**:
```json
{
  "success": true,
  "matched": false,
  "message": "Swipe recorded successfully."
}
```

**Mutual Match Response (`200 OK`)**:
```json
{
  "success": true,
  "matched": true,
  "match": {
    "id": "match_a1b2c3d4",
    "profile": {
      "id": "profile_001",
      "name": "Aarav",
      "age": 22,
      "photo": "https://randomuser.me/api/portraits/men/32.jpg",
      "bio": "Specialty coffee nerd, weekend trail runner, and late-night sci-fi movie buff.",
      "cityOrCollege": "Hyderabad",
      "interests": ["Coffee", "Cricket", "Sci-Fi", "Running"]
    }
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid JSON, missing `profileId`, or invalid `direction` (must be `"like"` or `"pass"`).
- `404 Not Found`: Profile does not exist.
- `409 Conflict`: Profile has already been swiped on.

### `GET /matches`

Returns all confirmed mutual matches ordered by most recent match first.

**Response (`200 OK`)**:
```json
{
  "matches": [
    {
      "id": "match_a1b2c3d4",
      "profile": {
        "id": "profile_001",
        "name": "Aarav",
        "age": 22,
        "photo": "https://randomuser.me/api/portraits/men/32.jpg",
        "bio": "Specialty coffee nerd, weekend trail runner, and late-night sci-fi movie buff.",
        "cityOrCollege": "Hyderabad",
        "interests": ["Coffee", "Cricket", "Sci-Fi", "Running"]
      }
    }
  ]
}
```

## 12. Matching Mechanism

Inside `recordSwipe()` (`src/services/discoverService.ts`), inside an `IMMEDIATE` SQLite transaction:
1. Validates `profileId` and `direction` (`"like"` or `"pass"`).
2. Verifies the profile exists and has not already been swiped (`swipes.profile_id` is `UNIQUE`).
3. Inserts the swipe into `swipes`.
4. Checks `direction === "like" && profile.has_liked_current_user === 1`.
5. Only when both are true does it insert a record into `matches` (`matches.profile_id` is `UNIQUE`) and return `matched: true` with the `match` object.

## 13. Privacy Implementation

- **Database Isolation**: `has_liked_current_user` exists only in the `profiles` table on the backend.
- **Strict SQL Projections**: `getFeed()` and `getMatches()` explicitly select only public columns (`id`, `name`, `age`, `photo`, `bio`, `city_or_college`, `interests`).
- **Indistinguishable Non-Match Responses**: Passing on an admirer or liking a non-admirer returns the exact same `{ success: true, matched: false, message: "Swipe recorded successfully." }` payload.
- **No Frontend Leaks**: No incoming-like flags, counts, or secret-admirer lists are ever sent to or stored in the browser.

## 14. Testing Instructions

Run the full automated test suite (service, database persistence, privacy, API routes, and React UI tests):

```bash
npm test
```

Run TypeScript typechecking, ESLint, and production build verification:

```bash
npx tsc --noEmit
npm run lint
npm run build
```
