<p align="center">
  <img src="assets/logo.svg" alt="dsh-code-animation" width="88" height="88">
</p>

<h1 align="center">dsh-code-animation · Inspiration Studio (v2.0)</h1>

<p align="center">
  A native end-to-end code animation studio for <strong>DeepSeek Harness (DSH) 0.3.0+ / 0.4.x</strong>.<br>
  Turn a one-line spark or an existing brief into a verified, audio-synced HD MP4 inside an isolated project sandbox: 1 Outline -> 2 Script -> 3 Theater.
</p>

<p align="center">
  <a href="./README.md">简体中文</a> · <a href="./README.en.md"><strong>English</strong></a> · <a href="./CHANGELOG.md">Changelog</a>
</p>

---

## Visual Tour

> All screenshots and GIFs below were rendered in an isolated sandbox using **100% synthetic demo data** (`Optical Prism`, `demo-studio`, etc.) directly from the plugin UI bundle and `StageSDK` engine, with zero personal workspace or conversation data.

<p align="center">
  <img src="assets/screenshots/demo-studio-flow.gif" alt="Inspiration Studio end-to-end flow demo" width="780">
  <br>
  <sub>End-to-end flow: Dark launchpad (3-card Idea Sparks gallery) -> Editorial Outline Deck -> Cognitive-bandwidth Script Board -> Live Stage Theater playback</sub>
</p>

| Deterministic Stage Output (`StageSDK` Live Render) | Stage Theater · Live Playback & 8-Frame Filmstrip |
| :---: | :---: |
| <img src="assets/screenshots/demo-stage-output.gif" alt="Optical prism animated output demo" width="420"> | <img src="assets/screenshots/v2-stage-theater.png" alt="Stage theater with cinema scrub track" width="420"> |
| 12-second pure-function `f(t)` optical prism dispersion animation implementing `window.__STAGE__ v2` | Locked at `00:07.2` climax frame with high-contrast chapter scrub track, diamond climax marker, and 8 live thumbnails |

| Launchpad · Light Theme (Model Picker & Vibe Vault) | Launchpad · Dark Theme (Idea Sparks Gallery) |
| :---: | :---: |
| <img src="assets/screenshots/v2-launchpad-light.png" alt="Launchpad light theme and saved vibe vault" width="420"> | <img src="assets/screenshots/v2-launchpad-dark.png" alt="Launchpad dark theme and idea sparks" width="420"> |
| Native DSH light tokens with model/reasoning picker, cross-workspace Saved Vibe Vault, and 6 animated style cards | Session-free LLM spark cards with orthogonal topic seeds and miniature vector composition previews |

| 1 Outline · Core Point & Switchable Angles | 2 Script · Causal Change & Reading Budget |
| :---: | :---: |
| <img src="assets/screenshots/v2-outline-deck.png" alt="Outline deck with core point and angles" width="420"> | <img src="assets/screenshots/v2-script-board.png" alt="Script board with cognitive bandwidth cues" width="420"> |
| Highlights `corePoint`, single `peakMoment`, continuous `visualMotif`, and two switchable `altAngles` | Shows `after_settle` caption timing, hold duration badge, `stateChange`, and live reading-budget warnings |

<p align="center">
  <img src="assets/screenshots/v2-portrait-split.png" alt="Portrait waiting stage with split task tree" width="680">
  <br>
  <sub>Portrait (`9:16`) waiting state: dual-theme latent canvas automatically splits side-by-side with the DSH task tree to prevent narrow-frame clipping</sub>
</p>

---

## Core Capabilities

### 1. Multi-Entry Storyboard Workflow & Human-Focal Narrative
- **Three entry points**: Start from a raw idea, paste or import a `.md / .txt / .json` outline/article/PRD, or bring an existing scene script directly to the board.
- **Two pacing modes**: Step-by-step guided production (default: read-first editorial preview cards with on-demand inline editing, reordering, and atomic disk sync) or one-click fast-track generation through stage verification.
- **Human-focal narrative guidance**: Enforces a single takeaway `corePoint` (plain-language friend-retell test), a single-climax invariant (`isClimax: true`), `contrastSetup` staging before the peak, up to two switchable `altAngles` narrative framings, and intentional blank scenes (`onScreenText: ""`) to prevent filler quotes.

### 2. Session-Free Inspiration Engine & Saved Vibe Vault
- **Idea Sparks (zero session clutter)**: Calls the host `ctx.get('llm').prepareCall` directly (never calls `sessions.create`), combining a four-dimensional true-random collision matrix, role-orthogonal topic seeds, and deterministic batch diversity checks.
- **Vibe Motion Style Generator**: Includes 25 curated Vibe Motion archetypes and 10 live miniature SVG motion previews encoding five-dimensional Style DNA (palette, visual world, motion physics, camera/transition grammar, and sound hints), tinted directly into the waiting latent canvas.
- **Saved Vibe Vault (dual-layer durable memory)**: Bookmark built-in, generated, or custom styles with instant persistence across `localStorage` and `~/.dsh/code-animation/favorite-styles.json`.
- **Launchpad model picker & decision provenance**: Loads the DSH global model catalog and binds the chosen model and reasoning effort directly to new sessions, while tracking explicit user choices separately from sample defaults (`fieldSources`).

### 3. Minimal Deterministic Stage Contract & Silent Model Adaptation
- Every generated `stage/index.html` implements a single minimal contract:
  ```js
  window.__STAGE__ = {
    version: 2,
    title, duration, fps, width, height, acts,
    seek(t), play(), pause()
  }
  ```
- **Pure-function `f(t)` determinism**: Every frame depends solely on time `t` and fixed PRNG seeds, guaranteeing drift-free scrubbing, concurrent multi-frame snapshots, and deterministic video export.
- **Silent adaptive model guidance (`lib/model-adapter.js`)**: Unlocks full WebGL2 / GLSL 300 es / Canvas 2D / SVG / kinetic typography freedom for flagship models, while quietly provisioning the zero-dependency `./stage-sdk.js` scaffold (analytic damped springs, 2.5D camera, deterministic noise) for agile models.

### 4. Isomorphic Procedural Audio-Visual Score (`StageSDK.createScore`)
- Zero external audio assets: provides musical scale helpers (`StageSDK.music`) and deterministic DSP primitives (`pad`, `pluck`, `glass`, `kick`, `impact`, `riser`, `whoosh`, `tick`, and `vacuum` pre-climax silence drops).
- Built-in mastering chain: stereo 4-comb Schroeder damped reverb, ping-pong delay, soft-knee `Math.tanh` saturation glue, zero-frame silence, smooth cosine outro fade, and 1-LSB TPDF dithering to standard 48kHz 16-bit stereo WAV.
- One timeline drives both live browser `AudioBuffer` scrubbing playback and offline `out/audio.wav` baking/muxing, validated by `audioAudit` inside `stage-verify.mjs`.

### 5. H1–H9 Honesty & Fidelity Loop + Cognitive Bandwidth Audit (`cognitiveAudit`)
- **Pre-code budget (`out/BUDGET.md`)**: Breaks each scene into action, camera, caption, and transition before writing HTML, honestly flagging items as achievable, degraded, or infeasible alongside visual-species, focus, and hold-window checks.
- **Beat-staggered verification (`stage-verify.mjs --stream-frames --beats`)**: Captures `PEAK`, `TXT`, and `HOLD` beat frames staggered by `captionTiming` (`after_settle` / `lead_in` / `hold_end` / `none`) and streams overview frames to the UI filmstrip in real time.
- **Blind visual check & ledger (`out/FIDELITY.md`)**: Performs a five-question caption-free visual read before consulting the script, then records each promise strictly from rendered frames as fulfilled, partial, or missed.
- **Snapshots & side-by-side comparison**: Supports `--snapshot` and `--compare-with latest`, flagging clipped/overlapping captions (`domTextIssues`), split multi-plaque frames (`multiTextAnchorFrames`), unsettled hold beats (`unsettledHoldBeats`), and insufficient reading budgets (`0.5s + 0.2s/char`).
- **Automated MP4 export**: Runs `stage-export.mjs` to synthesize missing audio tracks and mux HD `out/final.mp4`.

### 6. Native DSH Integration & Physical Project Isolation
- **Isolated project sandboxes**: Each new project lives in `<workspaceRoot>/projects/<projectId>/` (`stage/`, `out/`, `references/`, `tools/`, `.dca-versions/`), preventing cross-project contamination. `/project/list` and `/project/meta` reconcile unique directory ownership and recover project history cleanly.
- **Dual-theme & responsive layout**: Tracks DSH light/dark tokens dynamically, supports `16:9`, `9:16`, and `1:1` (automatically switching portrait/square waiting stages to a split frame + task-tree layout), four container width tiers (`wide / medium / compact / narrow`), high-contrast cinema scrub tracks, and pinpoint frame-locked revision notes.
- **Calm studio chrome**: The right-side DSH conversation drawer starts collapsed (`rightCollapsed: true`) and toggles on demand from the top bar; all UI icons are inline geometric SVGs over solid DSH surface tokens with zero UI gradients and zero layout shift.

---

## Requirements

- **Required**:
  - Node.js `>= 20`
  - DeepSeek Harness desktop app (`>=0.2.2-rc.3 <0.5.0`; verified against `0.3.0-rc.4` / `0.4.x` contracts)
- **Optional local tools** (for headless beat capture and MP4 muxing):
  - Google Chrome / Chromium / Edge / Brave (used by `stage-verify.mjs` via zero-dependency CDP)
  - `ffmpeg` (used by `stage-export.mjs` to encode and mux `out/final.mp4`)

---

## Installation

### Option A: Clone + Installer Script (Recommended)

```bash
git clone https://github.com/Kian-Oraish/dsh-code-animation.git
cd dsh-code-animation

# Optional: preview planned steps without modifying disk
./install.sh --dry-run

# Symlink into ~/.dsh/profiles/desktop and optionally link the built-in skill
./install.sh

# Read-only health check: symlink, registration, and bundle integrity
./install.sh --check
```

You can also pass a custom `DSH_HOME` and `PROFILE`:

```bash
./install.sh /path/to/dsh-home desktop
```

### Option B: Prebuilt GitHub Release Tarball

1. Download `dsh-code-animation-2.0.0.tgz` from [Releases](https://github.com/Kian-Oraish/dsh-code-animation/releases);
2. Extract and run `./install.sh` (or install the tarball directly into your DSH profile);
3. Restart `DeepSeek Harness.app` manually to load the updated host routes and client panel.

---

## Repository Layout

```text
dsh-code-animation/
├── assets/logo.svg               # Project logo
├── icon.svg                      # DSH sidebar icon
├── cordis.patch.yml              # Cordis bundle patch declaration
├── install.sh                    # Symlink installer, dry-run, and health check
├── lib/
│   ├── index.js                  # Cordis host entry (webServer + connection)
│   ├── host-core.js              # Dual fail-closed auth and HTTP API routes
│   ├── host-watcher.js           # Workspace fs.watch + NDJSON live stream
│   ├── story-engine.js           # Import parsing, narrative/cognitive normalization & atomic save
│   ├── model-adapter.js          # Silent model adaptation, soft hints & RAG block
│   ├── idea-sparks.js            # 4D random spark matrix and batch diversity enforcement
│   ├── vibe-styles.js            # 25 Vibe Motion style archetypes and LLM generator
│   ├── sample-telemetry.js       # Local anonymized sample/outcome evidence tracker
│   └── client.js                 # Deterministic bundle built by tools/build/bundle_client.mjs
├── src/client/                   # 16 modular client source files
│   ├── constants.js              # Preset styles, aspect ratios, defaults
│   ├── controller.js             # State controller and dual-channel sync
│   ├── i18n.js                   # Bilingual dictionary (zh / en)
│   ├── icons.js                  # Inline geometric SVG icon library
│   ├── live-timeline.js          # Event-stream projector and streaming asset extractor
│   ├── panel.js                  # Slot registration (sidebar.panellist + main)
│   ├── prompt-composer.js        # 5-phase prompt assembly & Style DNA injection
│   ├── store.js                  # Draft/project isolation, theme sync, normalization
│   ├── styles.js                 # Dual-theme semantic tokens & 4-tier responsive CSS
│   └── views/
│       ├── latent-canvas.js      # Ambient latent-space waiting canvas
│       ├── launchpad.js          # Multi-entry launchpad, model picker, sparks, vault
│       ├── live-timeline-bar.js  # Zero-CLS live pulse bar and code sketch drawer
│       ├── outline-deck.js       # Editorial outline deck and angle switching
│       ├── script-board.js       # Storyboard cards with causal/timing/hold controls
│       ├── stage-theater.js      # Player theater, scrub track, split layout, notes
│       └── task-tree-card.js     # Embedded/popover DSH task tree card
├── templates/stage-kit/          # Zero-dependency kit provisioned per project sandbox
│   ├── stage/index.html          # Sample deterministic stage using StageSDK.createScore
│   ├── stage/stage-sdk.js        # Springs, camera, noise & isomorphic audio engine
│   └── tools/                    # stage-verify.mjs / stage-export.mjs / lib/png.mjs
├── prompts/                      # 5 canonical prompt templates (01..05)
├── skills/code-animation-flash/  # Bundled execution skill and contract references
├── knowledge/                    # Spec v1 capability pack loader, validator & self-test
├── tools/                        # Client bundler and shared verify/export scripts
├── locale/                       # zh.json / en.json manifest localization
├── docs/                         # PACK_LOG.md and awesome-listing.yml
└── tests/                        # 14 automated test suites (node --test)
```

---

## HTTP API & Security Boundary

Every endpoint enforces **dual fail-closed authorization**:
1. Gateway admission check (compatible with DSH `0.3.0+` live `peer`, `connection.admit(req)`, and `0.2.x` `connection.requestRejection(req)`);
2. Per-process in-memory token `X-Code-Animation-Token` (`/token` issues the token to authorized callers; `/stage-preview` authorizes sandboxed iframe assets with a short-lived `ticket`).

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/code-animation/api/token` | Issue the per-process in-memory auth token |
| `GET` | `/code-animation/api/pack/state` | Inspect active capability pack state and history |
| `POST` | `/code-animation/api/pack/import` | Import a Spec v1 capability pack |
| `POST` | `/code-animation/api/pack/rollback` | Roll back to a previous pack version |
| `POST` | `/code-animation/api/pack/self-test` | Run pack self-test and approved-patch guard |
| `POST` | `/code-animation/api/project/bootstrap` | Initialize an isolated project sandbox and `stage-kit` |
| `POST` | `/code-animation/api/project/meta` | Update `stage/project.json` metadata |
| `GET` | `/code-animation/api/project/list` | Scan workspace `projects/*` and optional legacy root |
| `GET` | `/code-animation/api/project/state` | Read outline, script, stage, frames, and report state |
| `GET` | `/code-animation/api/project/watch` | Workspace `fs.watch` + NDJSON real-time stream |
| `POST` | `/code-animation/api/story/sparks` | Generate 3 session-free Idea Sparks cards |
| `POST` | `/code-animation/api/story/vibe-styles` | Generate Vibe Motion style cards without sessions |
| `GET` | `/code-animation/api/story/sample-stats` | Read local anonymized sample evidence statistics |
| `GET / POST` | `/code-animation/api/style-favorites` | Read or mutate the cross-workspace Saved Vibe Vault |
| `POST` | `/code-animation/api/story/parse-import` | Parse imported `.md / .txt / .json` outline or script |
| `POST` | `/code-animation/api/story/save` | Atomically save normalized `OUTLINE.json` / `SCRIPT.json` |
| `POST` | `/code-animation/api/project/snapshot` | Create a versioned project snapshot |
| `POST` | `/code-animation/api/project/restore` | Restore a previous project snapshot |
| `POST` | `/code-animation/api/project/verify` | Execute `stage-verify.mjs` checks and frame capture |
| `POST` | `/code-animation/api/project/export` | Launch background `stage-export.mjs` MP4 encoding |
| `GET` | `/code-animation/api/project/export-status` | Poll MP4 export progress and result |
| `GET / HEAD` | `/code-animation/api/stage-preview` | Serve isolated stage preview assets via short-lived `ticket` |
| `GET` | `/code-animation/api/artifact` | Safely read frames, contact sheets, reports, or video files |

---

## Capability Pack Compatibility (`dsh-code-film-study`)

The repository preserves the full `knowledge/` Spec v1 loader, validator, self-test guard, and `/code-animation/api/pack/*` routes:
- **Self-contained baseline**: `knowledge/packs/0.1.0/` ships as real files copied from `knowledge/sample-pack-v0.1.0/` (zero external symlinks required after cloning or installing from tarball).
- **Additive by design**: Import custom packs anytime via `node knowledge/import-pack.mjs <path>` or the host API; runs cleanly with zero setup when no external pack is present.

---

## Development & Testing

```bash
# Deterministically bundle src/client/* and prompts/*.md into lib/client.js
npm run build:client

# Verify lib/client.js has zero drift from sources
npm run check:client

# Run all 14 automated test suites (including zero-Emoji gate, CDP capture & cognitiveAudit)
npm test
```

> Note: `lib/client.js` is a generated bundle; edit `src/client/*` or `prompts/*.md` and run `npm run build:client` instead of editing `lib/client.js` directly.

---

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 Kian-Oraish.
