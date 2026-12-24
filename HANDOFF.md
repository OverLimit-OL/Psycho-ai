# PsychoAI handoff · 25 December 2026 · Cairo

## Start here

The latest completed task connected the signed-in user experience to Flask. The owner approved local user backend and frontend edits for that task. **No deployment was authorized or performed.** Keep future changes within the owner's requested scope. Ask before unrelated backend changes, external sends, spending, or destructive data operations. Keep private keys, account records, browser data and test fixtures out of releases.

At handoff, `main` was clean at `cee3329` before this documentation edit. Check `git status --short --branch` and `git log -1 --oneline` before working. Preserve subsequent edits. The current account code is already in that commit. December 23 deployment details at the end describe a static release only.

## Which app to open

| Local URL | Purpose |
| --- | --- |
| [localhost:5195/login](http://localhost:5195/login) | Current Flask account preview. Start here for registration, login, the signed-in workspace and guest comparisons. |
| [127.0.0.1:5194/guest](http://127.0.0.1:5194/guest) | Earlier Flask process. Its Python routes can lag behind the rebuilt frontend. Keep it running for the existing guest session. |
| [127.0.0.1:5193/dashboard](http://127.0.0.1:5193/dashboard) | Static UI preview. Auth forms and AI responses are simulated here. |

All three login URLs returned HTTP 200 during handoff. The 5195 user service is `psychoai-accounts-5195`. Check it with `systemctl --user status psychoai-accounts-5195`. It uses a separate session cookie and database under `$XDG_RUNTIME_DIR/psychoai-accounts-5195`. Runtime directories can disappear on logout or reboot. Use fictional data. Changing scheme, host or port changes browser storage. Stick to the exact URL when comparing journals.

**Avoid running Flask or importing `main` from the repository root for tests.** Startup opens `iv_moha_2FK.db` relative to the working directory and initializes account metadata. The root database is tracked by Git and contains an account. Two confirmed test entries were removed earlier with permission. Do not clear that account or other data. The browser suites below create isolated temporary databases. If the preview has stopped, a separate disposable instance can be started from the repository root with the following commands.

```sh
root="$PWD"
preview="$(mktemp -d)"
cd "$preview" || exit 1
PYTHONPATH="$root" "$root/venv/bin/python" -B -c 'from main import app; app.config["SESSION_COOKIE_NAME"]="psychoai_local_5195"; app.run(host="127.0.0.1", port=5195, debug=False)'
```

A fresh database creates new account IDs and storage namespaces. Do not use this fallback to recover existing accounts. The normal app can load project environment settings. Use the test harness for provider simulations.

## Current integration and privacy boundaries

- `main.py`, `templates/shell.html` and `templates/login.html` provide the account routes, CSRF tokens and page identity. Flask uses server-side sessions. Remember Me uses a 30-day lifetime. Plain user ID cookies no longer authenticate. Password or email changes invalidate older sessions. Logout requires a CSRF-protected POST.
- Both guests and signed-in users use the modern dashboard, Studio, chat, calendar, insights, reports, memories and templates. The existing `staticPreview` prop selects this workspace even under Flask. Check `data-service="flask"`, `data-workspace`, `props.account` and `props.passwordLogin` before changing mode checks. `/guest` redirects signed-in users to their dashboard.
- Under `frontend/landing/`, `Workspace.tsx`, `Account.tsx`, `DeskDetails.tsx` and `Preferences.tsx` cover auth, navigation and Settings. Open `/settings?section=account`. Password accounts can edit their email with their current password. Google accounts manage credentials through Google. The photo, flame preference, AI settings and other profile preferences stay local.
- `accountScope.ts` adds the account's stable random workspace ID to browser storage keys. Guest keys remain unchanged. See `studio/pages.ts`, `chatHistory.ts`, `localHistory.ts`, `preferences.ts`, `localAI.ts` and `Onboarding.tsx`. New writing and chat data stay in the browser. Signing out leaves local writing available for the next sign-in on that origin. Browser storage has no additional app-level encryption. Never merge guest writing into an account automatically.
- `/history` is the local archive. `/account/history` retains earlier reflections and export access. `/n/chat` retains the older signed-in analysis form. `/p/chat?chpaV1=…` supports owner-checked older history and local readers. The six synthetic entries, fake scores, sample archive tab and fictional profile defaults have been removed. Empty journals should stay empty.
- Account deletion requires typed confirmation and the current password for password accounts. Server deletion precedes browser cleanup. A local failure can leave data behind. Other devices retain their local copies. Use disposable accounts for all deletion tests.
- `base_ai/psycho.py`, `base_ai/service.py` and `guest_collector.py` handle live reflections, streaming and shared limits. Shared requests try configured Gemini, Groq and Cerebras providers in sequence. The 10 daily shared uses are network-based, reset at UTC midnight and are counted in process memory. A personal Gemini key stays in the tab and passes through Flask on requests. AI requests transmit selected text and context to providers. Do not promise that all data stays on device.
- `NewEntry.tsx`, `ChatHistory.tsx`, `chat-history.css` and `ReflectionFlow.tsx` implement streaming replies, raw-response inspection, the compact history sidebar and optional diagrams. Preserve the paper boat empty state, search when chats exist, resumable conversations and temporary-chat exclusion. Mermaid defaults to an empty string. Use a diagram for a requested visual or a sequence that benefits from one. Keep ordinary support and greetings text-only.
- `WorkspaceTour.tsx` and `Onboarding.tsx` guide users through the actual navigation and home sections before visiting the other tools. To replay, open `/dashboard?tour=1`. Keep English and Arabic, RTL layout, dark and light modes, responsive controls and reduced motion.

## Verification and open work

The account implementation passed the static build, 15 Python tests, the user-account browser suite and the streaming browser suite. The tests cover profile and password changes, session invalidation, recovery link reuse, history ownership, deletion, email reuse, guest separation, sign-in, streaming, fallback and cancellation. Browser checks used disposable contexts and simulated providers. Desktop and mobile Settings were inspected. This documentation pass checked the repository and local endpoints. It did not repeat the full implementation suite.

Run from the repository root. The working Python environment is `venv`. The separate `.venv` lacked a dependency during review.

```sh
venv/bin/python -B -m unittest discover -s tests
cd frontend
npm run build:static
node tests/user-accounts.mjs
node tests/analysis-stream.mjs
```

- **Release blocker** — The pre-existing admin login in `main.py` uses hardcoded credentials and can delete users. Admin access was outside the latest account task. Obtain approval to address it before exposing Flask. Review tracked database history and secrets separately. Never upload the repository root.
- **Configuration** — Google sign-in and recovery mail were simulated. Live provider behavior, Google OAuth origins and SMTP delivery remain unverified. See the README section “Local account integration” for `GOOGLE_CLIENT_ID`, `SECRET_KEY`, `SESSION_COOKIE_SECURE`, `PUBLIC_URL` and SMTP settings. Recovery requires a configured HTTPS public URL and mail service. Without them, the login page shows password help. Do not send real email or consume paid API quota for a smoke test.
- **Regression follow-up** — `frontend/tests/journey.mjs` still expects portions of the old dashboard, Settings and GET logout. `frontend/tests/public-pages.mjs` references the removed sample tab. Update those expectations before treating the older checklist below as a full pass. Preserve coverage of legacy history under `/account/history`. Flask-Session also reports a filesystem session interface deprecation warning.
- **Design review** — The avatar flame is still awaiting final visual approval. Preserve the approved design language and the constraints below. No new design direction or deployment was approved.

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
- `/new-entry` is فضفضة / Talk it through, separate from writing. Keep provider-neutral wording. Do not revive the three experimental designs or the discarded editorial sheet. `NewEntry.tsx` and `ChatPreferences.tsx` cover chat, voice notes, temporary mode and inline settings. Temporary chats cannot be saved. Explicitly saving a normal chat creates a local journal entry from user text with conversation metadata. The static preview simulates AI replies. Flask uses the streaming integration above.
- `/history` shows personal entries and `/p/chat?chpaV1=<id>` opens a reader. See `Archive.tsx` and `Dashboard.tsx`. Preserve empty states and RTL search alignment.
- `/insights` and `/calendar` share `JournalOverview.tsx`, `journalMonth.ts` and `journal-overview.css`. Public `/help` and `/privacy` use `Information.tsx`. Preserve route handling in `Workspace.tsx` and `frontend/build-static.mjs`.

## Product and source map

All component paths below are relative to `frontend/landing/`.

- Keep brand ink, periwinkle, Pally and Playpen Sans Arabic, the playful illustrations, time-of-day sky, reduced motion and light, dark and system modes. Keep the outer layout stable while switching Arabic and English. Scope direction to translated content. Preserve the shared header and the existing landing and 404 cat interactions.
- `page.tsx` and `Workspace.tsx` handle standalone pages and navigation. `Dashboard.tsx`, `DeskDetails.tsx` and `moodPrompts.ts` cover Home and writing prompts. Recent entries use local pages when available. Home shows saved entries and scores from available reflections.
- `/write` opens the approved studio. `/write?new=1` starts a blank entry. Keep the unblurred Home sky, aligned toolbar, chronological timeline, filters, mood pills, prompt shuffle, focus mode, trash, pinning and export. `studio/Studio.tsx`, `Timeline.tsx`, `Paper.tsx`, `SlashMenu.tsx` and `PaperBackground.tsx` cover the editor, slash commands such as `/pic`, and preset or uploaded paper backgrounds. Blank drafts stay out of the timeline until meaningful input. Preserve legacy metadata in `pages.ts`.
- Profile preferences including the selected avatar use localStorage. Journal content, embedded images, backgrounds and saved conversations use IndexedDB `psychoai-studio-v1`. Session storage remembers the active entry. Signed-in stores use the workspace suffix described above. No cloud sync or additional app-level encryption. Clearing site data or confirming Delete All Entries removes local writing. Export before destructive testing. A different origin has different data.
- `/settings` has one account-menu entry. `Preferences.tsx`, `preferences.ts`, `PictureSetting.tsx`, `settingsLeaves.ts` and `exportEntries.ts` cover provider, quota, conversation style, profile, privacy, JSON/CSV exports, avatar, app colors and optional falling leaves. Device accent depends on browser support and falls back to periwinkle. `/settings?section=account` opens account preferences.
- In the standalone static build, provider availability, local quota, password and account actions are previews. Use dummy keys there. `studio/Rituals.tsx` and `studio/conversation.ts` implement the insight drawer and local follow-ups. The request type and adapter are the starting point for future authorized backend work.
- `NatureSounds.tsx`, `natureAudio.ts`, `nature.css` and `sounds/` provide locally hosted nature recordings, the custom slider and shared Web Audio player. No automatic playback. Three quick taps on the wind icon within 1.2 seconds reveal Cat meows, Slime and Carpet cleaning as separate selectable loops. Unlocking is silent. Switching workspace screens keeps playback and choices. Refresh hides the extras, stops playback and retains volume and the last standard choice. Avoid music, singing and spoken content.
- `/licenses` consolidates project, media, font and bundled software notices. Update `Licenses.tsx` when adding media. The landing footer and Settings link here. Vite generates the dependency inventory and `frontend/build-static.mjs` embeds license texts in this route.

## Older static verification and release procedure

From `frontend/`, run `npm run build:static`. Use the existing preview at http://127.0.0.1:5193/dashboard or run `npm run preview:studio` if stopped. Rebuild and reload after edits. The standalone routes include /, /login, /register, /dashboard, /write, /settings and /licenses. /admin intentionally returns the cat 404. Preserve identical /site.js module URLs for lazy workspace imports to avoid a second React runtime.

Run the static browser tests from `frontend/` with Brave or BROWSER_PATH and the loopback preview available.

```sh
for test in writing-day leaf-fire picture journal-overview public-pages studio new-entry temporary-chat chat-preferences section-reveal settings licenses nature surprise; do
  node "tests/$test.mjs" || exit 1
done
```

The separate `npm test` journey starts Flask. Keep it separate from static verification. The quota test assumes the local date stays constant during the run. It can encounter the midnight refill. No physical phone testing was done.

For an explicitly authorized static-only release, move the previous generated `output/psychoai-playful/.vercel/output` aside before building. The static assembler copies files over an existing directory and can retain stale hashes. Inspect the new output. Stage only the linked `.vercel/project.json` and clean `.vercel/output` together under an isolated directory. Use Vercel prebuilt deployment from that directory. Check the public alias and the actual browser routes after publishing.

## December 24 verification

The final static build and the writing-day and picture suites passed locally. The writing-day test checks SVG movement, reduced motion, alignment, midnight rollover, streak continuity and the saved frame preference. Settings passed earlier in the session. The loop above is a broader regression checklist. No backend journey or deployment was performed for this update.

## Historical release record · December 23

Previous production deployment before this session was `dpl_5KukUqpisMEqSy7VfUqQ8BN1gE6J`. Keep this reference for rollback.

Published the static frontend on 23 December 2026 at [psychoai-playful.vercel.app](https://psychoai-playful.vercel.app). Deployment `dpl_9cJJrWY9tBxjZi7JKWp5AiEjaqDD` is [available here](https://psychoai-playful-cwxy7flay-abdulrahmanahmedgits-projects.vercel.app). No backend, environment file, database or handoff was uploaded.

The clean static build and all six local browser suites passed. Settings passed on rerun after the midnight quota reset. All seven public pages returned HTTP 200 and /admin returned its expected 404. The live /site.js SHA-256 matched the staged file. A fresh Brave session on the public alias passed silent triple-tap unlock, independent looping of the three extra sounds, navigation to the journal while playing, pause, retained volume and standard selection, refresh reset and re-unlock. The Flask journey was outside this release.
