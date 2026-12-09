# Todo + Gym

A personal productivity app: tasks with lists, subtasks, recurrence and AI breakdown, plus a gym tracker (templates, live sessions, rest timer, history). Data syncs per user through Firebase.

**Stack:** React 19 (React Compiler) · TypeScript · Vite · TanStack Router + Query · Firebase Auth + Firestore · Firebase AI Logic (Gemini) · Tailwind v4 · Zod · Vitest

## Getting started

```bash
npm install
cp .env.example .env    # fill in your Firebase web app config
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests (Vitest) |

### Firebase setup

1. Create a Firebase project and add a **Web app**. Copy its config into `.env`.
2. Enable **Authentication** with the sign-in providers you use.
3. Create a **Firestore** database.
4. (Optional) Enable **AI Logic → Gemini Developer API** for the AI task breakdown.
5. Publish these security rules (**Firestore → Rules → Publish**). Without them, test mode locks the database after 30 days:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

All data lives under `users/{uid}/...`: `tasks`, `lists`, `workoutTemplates`, `workouts`. That's why one rule covers every feature, including future ones like `diary`.

## Project structure

```
src/
  app/        routes, app shell, sidebar
  core/       firebase, dates, theme, generic Firestore hook
  features/   auth/  tasks/  lists/  gym/   (each one exposes a public API through index.ts)
  services/   aiService (Gemini)
```

Layering: `app → features → core`. Features import each other only through their `index.ts` barrel.

---

## Roadmap

- [x] **Phase 1–3:** Tasks, lists, recurrence, AI breakdown, gym tracker, auth, Firestore sync
- [x] **Phase 4:** Android APK and phone reminders (code done; needs testing on a real phone)
- [x] **Phase 4.5:** TickTick-style tasks (right-click menu, skip, collapse, drag reorder, inline rename, tags), habits, calendar (FullCalendar), gym weekly plan / targets / last-time hints / progress chart (Recharts)
- [ ] **Phase 5:** Daily diary
- [ ] **Phase 6:** Google sign-in (native plugin) + Google Calendar sync
- [ ] **Later:** see [Ideas](#ideas)

## Next up (todo)

1. [ ] Install Android Studio, build the APK (steps below), install it on your phone.
2. [ ] Test reminders on the phone: daily reminder fires; a timed task notifies; completing/deleting it cancels the notification.
3. [ ] Check Google sign-in works inside the app (see note under Build the APK).
4. [ ] App icon and splash screen (`npx @capacitor/assets generate` from a 1024×1024 `assets/icon.png`).
5. [ ] Commit Phase 4 and push to GitHub.
6. [ ] Click through the new features on web and phone: right-click/long-press menu, drag reorder (touch), #tags in quick add, habits streaks, calendar drag-to-reschedule, gym weekly plan.
7. [ ] Start Phase 5: the diary. Write `diaryLogic.ts` (day keys, streaks) and its tests first.

### Phase 4: Android APK and daily reminders

**Done:** `src/features/reminders/` (Settings page at `/settings`, daily reminder, task due-time reminders), `capacitor.config.ts`, and the `android/` project. Task reminders are recomputed from the live task list, so they also follow edits made on another device. Only tasks with a due *time* notify; all-day tasks don't. Reminder settings are stored on each device, because notifications are scheduled per device.

Wrap the web app with Capacitor and add native local notifications.

**Build**
- Add `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/local-notifications`.
- `capacitor.config.ts`: `webDir: 'dist'`.

**Features**
1. **Settings page** (new route `/settings`)
   - "Daily Reminder" toggle and time picker (default 08:00).
   - Turning it on asks for Android notification permission. If the user denies it, turn the toggle back off and explain why.
   - Schedule one repeating daily notification: *"Daily Check-in: review your tasks and gym session for today."*
2. **Task due-date reminders**
   - When a task with a due date/time is created or updated, (re)schedule its notification.
   - Cancel it when the task is completed or deleted.
   - Derive a stable numeric notification ID from the task ID (Android needs int IDs).
3. Keep notification code behind a small `reminders` module. On the web it does nothing (`Capacitor.isNativePlatform()`), so the browser build still works.

**Build the APK**

```bash
# already done once in this repo (packages, capacitor.config.ts, android/ folder)
# npx cap add android

# every time you change the web code:
npm run build
npx cap sync android
npx cap open android
```

In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. The file is at `android/app/build/outputs/apk/debug/app-debug.apk`. For a signed release, use **Build → Generate Signed Bundle / APK**.

> Firebase Auth inside the Android WebView: add the Android app in Firebase Console. If Google sign-in popups fail, switch to `signInWithRedirect` or a Capacitor auth plugin.

### Phase 5: Daily diary

One entry per day for writing about the day, linked to what you did that day.

**Data:** `users/{uid}/diary/{YYYY-MM-DD}`. Using the date as the document ID means one entry per day, with no extra query needed.

**Day = the phone's local time zone** (decided). The key comes from `toDayKey(new Date())` in `core/dates.ts`, the same rule tasks use. So writing at 00:30 goes into the new day, and when you travel, "today" follows the phone. Store `createdAt` as a full timestamp, so the real moment is never lost.

```ts
type DiaryEntry = {
  date: string          // 'YYYY-MM-DD', same as the doc id
  text: string
  mood?: 1 | 2 | 3 | 4 | 5
  tags: string[]
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

**Features**
1. `/diary` route with a calendar or list of past days. Today's entry opens by default.
2. Editor that autosaves with a debounce. Show a "Saved" / "Saving…" state.
3. Mood picker and tags.
4. A read-only **"Today"** panel next to the editor: tasks completed that day and the gym session, if any. Read it from the existing `tasks` / `gym` barrels. Don't copy that data into diary docs.
5. Search past entries (client-side filtering is fine at personal scale).
6. Optional: let the Phase 4 daily reminder link to today's diary ("How did today go?"), plus an evening reminder time.
7. Optional: an AI weekly summary of entries through `aiService`.

**Module:** `src/features/diary/` with `types.ts`, `diaryRepo.ts`, `useDiary.ts`, `components/`, `index.ts`. Put pure logic (date keys, streaks) in `diaryLogic.ts` and unit-test it.

### Ideas

- Streaks and stats dashboard (tasks done, workouts per week, diary streak)
- Offline persistence (`persistentLocalCache` in Firestore)
- Export data (JSON) and backup
- Home-screen widget for today's tasks (Android)
