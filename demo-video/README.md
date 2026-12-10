# TindaHub launch reel

A local, reproducible product film recorded from the real Laravel/Inertia application. The renderer is a separate Git clone in `programatic-demo/`, pinned to `ashrafchowdury/programatic-demo` revision `5104336d21edec84c78c1a35964e7d08b93703bf`. No paid API, hosted video renderer, or AI video service is used.

## Regenerate after a website change

From this directory in PowerShell:

```powershell
npm run setup
npm run video
```

Requires Node 22+, pnpm 10, PHP with PDO SQLite, the POS application's Composer/npm dependencies, and full system FFmpeg/FFprobe on PATH. Setup clones the pinned engine when absent, installs its locked dependencies (including Remotion 4.0.506 and Zod 4.4.3), installs Chromium, and applies the versioned Windows adapters and TindaHub configuration. Internet access is needed only to install dependencies and any fonts the existing app requests. Rendering is local.

`npm run video` builds the current application, chooses an unused loopback port, starts the real app, creates a fresh isolated demo database, signs in with a fictional owner account, records the workflows, converts the lossless capture, renders a review demo, cuts animated cards with real footage, synthesizes a soundtrack to match the exact film duration, and verifies the final MP4. The owned PHP server stops on completion or failure. The final reel uses the full camera shutter; the standalone review demo skips that duplicate pass.

**Output:** `output/tindahub-launch.mp4`. Verification and review stills are beside it. The database and logs are in `.runtime/` and the renderer's `.diag/`. Generated media, dependencies, profiles and demo database are ignored by Git.

## Useful commands

```powershell
npm run smoke                  # Offline fixture: record → convert → render
npm run check                  # Drive real UI and complete a demo sale, no recording
node run.mjs --skip-build       # App was already built
node run.mjs --render-only      # Recut existing footage after editing titles / storyboard
npm run verify                 # Decode, probe, audio levels, black-frame checks, review stills
```

`DEMO_GL=swiftshader` can be set in the shell for a machine without a usable GPU; it renders more slowly. `DEMO_CONCURRENCY` defaults to 2 to bound memory use.

## What to edit

- `storyboard.md`: narrative and supported product claims.
- `flow.ts`: actual UI actions, accessible selectors, cursor pacing and click-driven camera clusters. It is copied into the engine before each run. The app URL comes from `DEMO_URL_TINDAHUB`, automatically provided by the runner.
- `reel.ts`: animated card copy, beat-anchored cuts, soundtrack, and final 1080p output. Beat labels follow interaction timing after a re-shoot.
- `seed.php`: deterministic fictional catalog, orders, roles, stock and product SVG illustrations. Every number shown by the dashboard is computed by the real app from these rows.
- `adapt-renderer.mjs`: TindaHub brand pack/background plus Windows JS-entry-point and concat-path fixes. `FrameVideo.tsx` renders the original CDP PNG frames at their captured timestamps, avoiding Windows WebCodecs timeouts and repeated 4K decoder seeks while preserving the camera's 8/16-sample shutter. No application component is patched.
- `renderer-package.json` / `renderer-pnpm-lock.yaml`: exact renderer dependencies, overlaid onto the pinned clone by setup.

The existing `marketing/video/scripts/create-audio-upbeat.mjs` synthesizes the original soundtrack without samples or external services. The browser-only sessions contain fictional fixture credentials; no real login is needed.

## Data isolation

The runner overrides database, session cookie, mail, queue, broadcast, config cache and route cache settings only in its child processes. `seed.php` refuses every database except `demo-video/.runtime/demo.sqlite`. The app's `.env`, routes, roles, controllers, UI and live database are unchanged. A check or recording completes a real checkout only inside this fixture database. No mocked page or substituted API response is filmed.

The film demonstrates sales analytics, catalog/variant inventory, a cash checkout and its payment summary. Card-payment recording in the product should not be described as card processing. All product illustrations and customer activity are fictional demo content.

## Verified delivery

The December 10, 2026 cut is 33.93 seconds, 1920 × 1080, H.264/AAC, 30 fps, with BT.709 color tags. Full decode and black-frame checks passed; the original soundtrack measured −16 LUFS and −1.3 dBFS true peak. Visual review included the title cards, animated chart, filtered inventory result, variant picker, completed checkout and payment summary.

Application production build passed. The existing checkout/dashboard PHP tests passed (8 tests, 61 assertions); renderer tests passed (1,010 tests), and the renderer type check passed. The recorded sale and its stock decrements were checked against the isolated database. `output/verification.json` holds export measurements; `.runtime/sale-verification.json` holds checkout checks. No application functionality was changed.
