# PsychoAI handoff · 24 December 2026 · Cairo

## Start here

**Frontend only. Do not change the backend or deploy without fresh owner approval.** The December 23 release record below is historical. The December 24 changes are local. Read this file, then run `git status --short`. The checkout on `main` at `14c5c23` has substantial uncommitted work, including new source files, tests and generated asset replacements. Preserve it. Avoid blanket staging, resets and cleanup. Use fictional data in a disposable browser context. Never publish private data, keys, test fixtures or the repository root.

## Open review · streak flame

Use the [owner’s flame artwork](output/playwright/flame-review/image_2c3f32.png) and [framing reference](output/playwright/flame-review/framing.png) for review only. Preserve the user's own picture, mascot or initials. The revised artwork uses sweeping side curves, a windblown crest, flat orange `#FF6B1A`, yellow `#FFF038` ribbons and five rising splinters. Avoid triangular spikes, gradients, glow, outlines and rotation. Visual approval is pending.

- [Motion preview](output/playwright/flame-review/motion.gif) · [Studio](output/playwright/flame-review/en-light-studio.png) · [Mobile menu](output/playwright/flame-review/ar-dark-menu.png) · [Settings](output/playwright/flame-review/ar-dark-account.png). These local previews use a fictional mascot. The stills show reduced motion. The GIF synchronizes the ember loops for a seamless preview. The app staggers their durations.
- Open `/write?new=1`, type a fictional sentence and wait for save. Check the header, mobile menu, dropdown count and `/settings?section=account` frame switch. The switch hides the decoration and preserves the count. Check Arabic and English, both themes and reduced motion.
- `Avatar.tsx` wraps the existing avatar in `FlameAvatarFrame.tsx`. The SVG's circular opening stays fixed at (60, 68) with a 39-unit radius over a 40.5-unit avatar radius while the two layers animate. Preserve the exact 120 by 128 aspect ratio. `flamePaths.ts` generates the upward wave and core flicker for SVG path morphing. `FlameAvatarFrame.tsx` disables morphing for reduced motion. `avatar-flame.css` controls the embers and their reduced motion state. Frame widths are 40px in the header and 88px in Settings. `DeskDetails.tsx` handles the dropdown and mobile trigger. `Preferences.tsx` and `preferences.ts` own the switch.
- `useDailyWriting.ts` reads local pages and shares save timestamps across tabs. Saving a nonblank title or body change or explicitly saving a text chat counts. Mood alone does not. The flame turns off at local midnight. Yesterday’s streak remains in the dropdown until the next writing day is missed. `studio/Studio.tsx` and `studio/pages.ts` retain prior writing dates for edits across days. Older edits without recorded dates cannot be reconstructed. The monthly Insights streak uses entry creation dates, so it can differ from the avatar count.

### Settings leaf interaction

With falling leaves enabled, a leaf passing close to a visible lit avatar in Settings ignites, shrinks and disappears. This includes the navbar and the larger account preview. `settingsLeaves.ts` checks the moving leaves against the frame bounds and `preferences.css` draws the brief orange and yellow flame. The interaction respects reduced motion and the frame switch. Test with `node tests/leaf-fire.mjs` from `frontend/` using the local preview. The static build and leaf test passed after this addition.

## Workspace changes · December 24

- Keep the approved Home and My Journal designs. The centered desktop nav includes Home, Talk it through, My Journal, Insights and Calendar. History stays an icon beside the entries heading in the journal sidebar. Preserve the shared sky and section reveals.
- `/new-entry` is فضفضة / Talk it through, separate from writing. Keep provider-neutral wording. Do not revive the three experimental designs or the discarded editorial sheet. `NewEntry.tsx` and `ChatPreferences.tsx` cover chat, voice notes, temporary mode and inline settings. Temporary chats cannot be saved. Explicitly saving a normal chat creates a local journal entry from user text with conversation metadata. AI replies remain local previews.
- `/history` shows personal entries, `/history?samples=1` shows examples, and `/p/chat?chpaV1=<id>` opens a reader. See `Archive.tsx` and `Dashboard.tsx`. Keep samples separate and preserve RTL search alignment.
- `/insights` and `/calendar` share `JournalOverview.tsx`, `journalMonth.ts` and `journal-overview.css`. Public `/help` and `/privacy` use `Information.tsx`. Preserve route handling in `Workspace.tsx` and `frontend/build-static.mjs`.

## Product and source map

All component paths below are relative to `frontend/landing/`.

- Keep brand ink, periwinkle, Pally and Playpen Sans Arabic, the playful illustrations, time-of-day sky, reduced motion and light, dark and system modes. Keep the outer layout stable while switching Arabic and English. Scope direction to translated content. Preserve the shared header and the existing landing and 404 cat interactions.
- `page.tsx` and `Workspace.tsx` handle standalone pages and navigation. `Dashboard.tsx`, `DeskDetails.tsx` and `moodPrompts.ts` cover Home and writing prompts. Recent entries use local pages when available. Home can show labeled examples.
- `/write` opens the approved studio. `/write?new=1` starts a blank entry. Keep the unblurred Home sky, aligned toolbar, chronological timeline, filters, mood pills, prompt shuffle, focus mode, trash, pinning and export. `studio/Studio.tsx`, `Timeline.tsx`, `Paper.tsx`, `SlashMenu.tsx` and `PaperBackground.tsx` cover the editor, slash commands such as `/pic`, and preset or uploaded paper backgrounds. Blank drafts stay out of the timeline until meaningful input. Preserve legacy metadata in `pages.ts`.
- Profile preferences including the selected avatar use localStorage. Journal content, embedded images, backgrounds and saved conversations use IndexedDB `psychoai-studio-v1`. Session storage remembers the active entry. No cloud sync, account isolation or application encryption. Clearing site data or confirming Delete All Entries removes local writing. Export before destructive testing. A different origin has different data.
- `/settings` has one account-menu entry. `Preferences.tsx`, `preferences.ts`, `PictureSetting.tsx`, `settingsLeaves.ts` and `exportEntries.ts` cover provider, quota, conversation style, profile, privacy, JSON/CSV exports, avatar, app colors and optional falling leaves. Device accent depends on browser support and falls back to periwinkle. `/settings?section=account` opens account preferences.
- Provider availability, local quota, key format checks, password and account actions are previews. No real Gemini request is made. The key preference records a saved flag. `studio/Rituals.tsx` and `studio/conversation.ts` implement the insight drawer and local follow-ups. The request type and adapter are the starting point for future authorized backend work.
- `NatureSounds.tsx`, `natureAudio.ts`, `nature.css` and `sounds/` provide locally hosted nature recordings, the custom slider and shared Web Audio player. No automatic playback. Three quick taps on the wind icon within 1.2 seconds reveal Cat meows, Slime and Carpet cleaning as separate selectable loops. Unlocking is silent. Switching workspace screens keeps playback and choices. Refresh hides the extras, stops playback and retains volume and the last standard choice. Avoid music, singing and spoken content.
- `/licenses` consolidates project, media, font and bundled software notices. Update `Licenses.tsx` when adding media. The landing footer and Settings link here. Vite generates the dependency inventory and `frontend/build-static.mjs` embeds license texts in this route.

## Local verification and release procedure

From `frontend/`, run `npm run build:static`. Use the existing preview at http://127.0.0.1:5193/dashboard or run `npm run preview:studio` if stopped. Rebuild and reload after edits. The standalone routes include /, /login, /register, /dashboard, /write, /settings and /licenses. /admin intentionally returns the cat 404. Preserve identical /site.js module URLs for lazy workspace imports to avoid a second React runtime.

Run the static browser tests from `frontend/` with Brave or BROWSER_PATH and the loopback preview available.

```sh
for test in writing-day leaf-fire picture journal-overview public-pages studio new-entry temporary-chat chat-preferences section-reveal settings licenses nature surprise; do
  node "tests/$test.mjs" || exit 1
done
```

The separate `npm test` journey starts Flask. Keep it separate from static verification. The quota test assumes the local date stays constant during the run. It can encounter the midnight refill. No physical phone testing was done.

For an authorized release, move the previous generated `output/psychoai-playful/.vercel/output` aside before building. The static assembler copies files over an existing directory and can retain stale hashes. Inspect the new output. Stage only the linked `.vercel/project.json` and clean `.vercel/output` together under an isolated directory. Use Vercel prebuilt deployment from that directory. Check the public alias and the actual browser routes after publishing.

## December 24 verification

The final static build and the writing-day and picture suites passed locally. The writing-day test checks SVG movement, reduced motion, alignment, midnight rollover, streak continuity and the saved frame preference. Settings passed earlier in the session. The loop above is a broader regression checklist. No backend journey or deployment was performed for this update.

## Historical release record · December 23

Previous production deployment before this session was `dpl_5KukUqpisMEqSy7VfUqQ8BN1gE6J`. Keep this reference for rollback.

Published the static frontend on 23 December 2026 at [psychoai-playful.vercel.app](https://psychoai-playful.vercel.app). Deployment `dpl_9cJJrWY9tBxjZi7JKWp5AiEjaqDD` is [available here](https://psychoai-playful-cwxy7flay-abdulrahmanahmedgits-projects.vercel.app). No backend, environment file, database or handoff was uploaded.

The clean static build and all six local browser suites passed. Settings passed on rerun after the midnight quota reset. All seven public pages returned HTTP 200 and /admin returned its expected 404. The live /site.js SHA-256 matched the staged file. A fresh Brave session on the public alias passed silent triple-tap unlock, independent looping of the three extra sounds, navigation to the journal while playing, pause, retained volume and standard selection, refresh reset and re-unlock. The Flask journey was outside this release.
