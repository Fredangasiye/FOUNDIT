# FOUNDIT

This file is read at the start of every Claude Code session. Keep it short.

## Token efficiency rules

Goal: minimise unnecessary token use, API cost and context without compromising code quality.

**Before every action, ask: is this necessary to complete the user's request? If not, don't do it.**

1. **Model selection:** Haiku for simple tasks and quick questions. Sonnet for everyday coding, debugging and implementation. Opus only for complex reasoning, architecture and difficult problems.
2. **Context:** Don't scan the entire project unnecessarily; inspect only files relevant to the current task. Don't read generated folders (`node_modules`, `dist`, `build`). Don't reread files already understood. Use `/compact` when a conversation gets lengthy. Start a new conversation for an unrelated task.
3. **Coding:** Identify the relevant files before changing anything. Make targeted changes, not whole-file rewrites. Preserve existing functionality and architecture. Don't modify unrelated components. Avoid unnecessary refactoring or feature additions. Reuse existing components, functions and styles.
4. **Testing:** Run only tests relevant to the change. Don't run the full suite repeatedly, or rerun passing tests unless something changed. Report errors concisely.
5. **Communication:** Keep responses short and factual. No lengthy explanations of straightforward changes. Don't repeat what is established. Summarise what changed, which files were modified and any outstanding issues. Ask questions only when clarification is genuinely necessary.
6. **Documentation:** Keep the project guide below up to date. Update it when a significant architectural change occurs.
7. **Task management:** Break large tasks into small independent stages: understand the requirement, identify relevant files, implement, run targeted tests, report completion. Skip unnecessary planning or investigation for straightforward tasks.

Prioritise efficient execution, minimal context, targeted code changes and reliable results.

## Project guide

**Overview:** FOUNDIT, a community board for residential estates: lost, found, for sale, services and events. Anyone can post without an account; an admin can delete posts.

**Stack:** React 18, TypeScript, Vite 5, Tailwind 3, Firebase (Firestore, Storage). Hosted on Vercel. No tests.

**Key files**
- `src/main.tsx` starts `src/AppPublic.tsx`, **the live app**. `App.tsx`, `AppSimple.tsx`, `useAuthDemo.ts` and `usePostsDemo.ts` are other versions; leave them alone.
- `src/hooks/usePostsPublic.ts`: posts and admin. `src/services/`: Firestore, storage and images.
- `src/components/`: pages and cards. `src/config/estates.ts`: estates. `src/config/firebase.ts`: Firebase. `src/types.ts`: types.
- `firestore.rules`, `firebase-storage.rules`: access rules.
- The setup and checklist `.md` files are history. Start with `SETUP.md` and open the others only if a task needs them.

**Conventions:** Compress images before upload (`src/utils/imageCompression.ts`). Add estates in `estates.ts`. Use the existing page and card components.

**Build and deploy:** `npm install`, `npm run dev` (port 5173), `npm run build` (into `dist/`), `npm run lint`. The live version (Vercel project `foundit`) was uploaded from a computer in November 2025 and has features that are not in this repo, such as extra estate management and deleting several posts at once. **Don't promote a build of `main` to production** until that code is found and committed. Production is rolled back to the uploaded version, so pushes to `main` build but don't go live.

**Settings:** `VITE_FIREBASE_*` in `.env` (names in `SETUP.md`).

**Limitations:** The Firebase free plan has daily limits (`FIREBASE_QUOTA_SOLUTIONS.md`). Estate migrations are switched off in production because they caused a white screen. `app.py` and `~$app.txt` are leftovers. This repository is public.
