# PsychoAI handoff · 23 December 2026 · Cairo

## Start here

The owner approved My Journal. The latest session completed Settings, ambient audio and Licenses, then requested a handoff and a deployment of the static frontend. No additional redesign is pending. Keep the approved landing, authentication V4, Dashboard and Journal intact. Read this file and check `git status --short` before editing. Much of this workspace is untracked, including the frontend and generated assets. A fresh clone may omit this work. Preserve existing changes, including the unrelated Flask, template and SQLite edits. Avoid blanket staging, resets and cleanup.

This release covers only the static frontend. Backend work, real account or Gemini connections, and any further public deployment need separate approval. Never publish the repository root, environment files, database, user content, screenshots or test fixtures. The linked Vercel project is `psychoai-playful`. The public frontend uses a fictional profile and browser storage. Use fictional entries and dummy keys for testing.

## Product and source map

All component paths below are relative to `frontend/landing/`.

- Keep brand ink, periwinkle, Pally and Playpen Sans Arabic, the playful illustrations, time-of-day sky, reduced motion and light, dark and system modes. Keep the outer layout stable while switching Arabic and English. Scope direction to translated content. Preserve the shared header and the existing landing and 404 cat interactions.
- `page.tsx` and `Workspace.tsx` handle standalone pages and navigation. `Dashboard.tsx`, `DeskDetails.tsx` and `moodPrompts.ts` cover Home and writing prompts. The dashboard has fixture data. Its charts do not track the browser journal.
- `/write` opens the approved studio. `/write?new=1` starts a blank entry. Keep the unblurred Home sky, aligned toolbar, chronological timeline, filters, mood pills, prompt shuffle, focus mode, trash, pinning and export. `studio/Studio.tsx`, `Timeline.tsx`, `Paper.tsx`, `SlashMenu.tsx` and `PaperBackground.tsx` cover the editor, slash commands such as `/pic`, and preset or uploaded paper backgrounds. Blank drafts stay out of the timeline until meaningful input. Preserve legacy metadata in `pages.ts`.
- Journal content, pictures, backgrounds and conversation history are local to IndexedDB `psychoai-studio-v1`. Session storage remembers the active entry. No cloud sync, account isolation or application encryption. Clearing site data or confirming Delete All Entries removes local writing. Export before destructive testing. A different origin has different data.
- `/settings` has one account-menu entry. `Preferences.tsx`, `preferences.ts`, `PictureSetting.tsx`, `settingsLeaves.ts` and `exportEntries.ts` cover provider, quota, conversation style, profile, privacy, JSON/CSV exports, avatar, app colors and optional falling leaves. Device accent depends on browser support and falls back to periwinkle. `/settings?section=account` opens account preferences.
- Provider availability, local quota, key format checks, password and account actions are previews. No real Gemini request is made. The key preference records a saved flag. `studio/Rituals.tsx` and `studio/conversation.ts` implement the insight drawer and local follow-ups. The request type and adapter are the starting point for future authorized backend work.
- `NatureSounds.tsx`, `natureAudio.ts`, `nature.css` and `sounds/` provide locally hosted nature recordings, the custom slider and shared Web Audio player. No automatic playback. Three quick taps on the wind icon within 1.2 seconds reveal Cat meows, Slime and Carpet cleaning as separate selectable loops. Unlocking is silent. Switching workspace screens keeps playback and choices. Refresh hides the extras, stops playback and retains volume and the last standard choice. Avoid music, singing and spoken content.
- `/licenses` consolidates project, media, font and bundled software notices. Update `Licenses.tsx` when adding media. The landing footer and Settings link here. Vite generates the dependency inventory and `frontend/build-static.mjs` embeds license texts in this route.

## Local verification and release procedure

From `frontend/`, run `npm run build:static`. Use the existing preview at http://127.0.0.1:5193/dashboard or run `npm run preview:studio` if stopped. Rebuild and reload after edits. The standalone routes include /, /login, /register, /dashboard, /write, /settings and /licenses. /admin intentionally returns the cat 404. Preserve identical /site.js module URLs for lazy workspace imports to avoid a second React runtime.

Run the static browser tests from `frontend/` with Brave or BROWSER_PATH and the loopback preview available.

```sh
for test in studio settings picture licenses nature surprise; do
  node "tests/$test.mjs" || exit 1
done
```

The separate `npm test` journey starts Flask. Keep it separate from static verification. The quota test assumes the local date stays constant during the run. It can encounter the midnight refill. No physical phone testing was done.

For an authorized release, move the previous generated `output/psychoai-playful/.vercel/output` aside before building. The static assembler copies files over an existing directory and can retain stale hashes. Inspect the new output. Stage only the linked `.vercel/project.json` and clean `.vercel/output` together under an isolated directory. Use Vercel prebuilt deployment from that directory. Check the public alias and the actual browser routes after publishing.

## Release record

Previous production deployment before this session was `dpl_5KukUqpisMEqSy7VfUqQ8BN1gE6J`. Keep this reference for rollback.

Published the static frontend on 23 December 2026 at [psychoai-playful.vercel.app](https://psychoai-playful.vercel.app). Deployment `dpl_9cJJrWY9tBxjZi7JKWp5AiEjaqDD` is [available here](https://psychoai-playful-cwxy7flay-abdulrahmanahmedgits-projects.vercel.app). No backend, environment file, database or handoff was uploaded.

The clean static build and all six local browser suites passed. Settings passed on rerun after the midnight quota reset. All seven public pages returned HTTP 200 and /admin returned its expected 404. The live /site.js SHA-256 matched the staged file. A fresh Brave session on the public alias passed silent triple-tap unlock, independent looping of the three extra sounds, navigation to the journal while playing, pause, retained volume and standard selection, refresh reset and re-unlock. The Flask journey was outside this release.
