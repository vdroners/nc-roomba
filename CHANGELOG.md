# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.12.9] - 2027-01-01

### Changed
- NC family banner above the status strip, laid out like the NC-GCS app shell: the colour tile (moved out of the strip), the app name "NC Roomba", and the robot name as the subtitle ("Roomba" until a robot has reported). It is 56 px high, tinted with the app accent, and follows the Nextcloud light / dark theme. The status strip beneath keeps all of its chips. A `banner-actions` slot leaves room on the right for controls.
- New `css/nc-family-tokens.scss`: the few NC-GCS theme tokens the banner uses (`--nc-gcs-bg-surface`, text, border, font, radius, spacing, banner height), same names and dark / light values as `nc-gcs-theme.css`, scoped to the app's roots. The rest of the palette is unchanged.
- The app accent (`--nc-app-accent`) is now the tile emerald `#34d399` instead of brass `#c4a574`, and is used for identity only: the banner, the active section tab and the focus ring (`#047857`, the tile's dark stop, on the light theme). Status chips, badges, the active timeline band, the identity card and list selections moved to a `--nc-roomba-brass-soft` token that keeps their current brass colour.
- Tests: `vitest.config.cjs` gains a small test-only Vue 2 SFC loader so specs can mount real components; `bannerTile.spec.js` now mounts the AppShell and checks the banner, and `familyTheme.spec.js` checks the accent and the tokens.

## [0.12.8] - 2027-01-01

### Changed
- The status strip at the top left of the app now starts with the NC Roomba colour tile (`img/banner-tile.svg`, 36 x 36 px): the white robot glyph on a rounded green gradient square. It sits to the left of the robot name chip; the chips stay centred on it in the light and the dark theme.

## [0.12.7] - 2027-01-01

### Changed
- New app icon: a robot vacuum seen from above (body, bumper band, button). The top-bar `img/app.svg` is now white (it used `currentColor`, which renders black, so it clashed with the other apps and vanished on a bright header). The new dark `img/app-dark.svg` is used by the Administration settings section, notifications and activity, so the icon shows in the light and the dark theme.

## [0.12.6] - 2026-11-14

### Added
- **Stop before docking when the bin is full** (default on). The dock sits
  under a bookshelf, so emptying the bin there is awkward. When a mission
  heads home (`hmPostMsn`, `hmMidMsn`, or `hmUsrDock`) with a full bin, the
  bridge pauses the robot where it is and Nextcloud notifies: "Roomba stopped
  before docking — bin is full. Empty it, then press Home to send it to
  charge." Fires once per mission; a user Home / Dock command is never
  intercepted, so you can still send it to charge after emptying. Toggle is in
  Settings and stored in the bridge config (not a robot firmware preference).

## [0.12.5] - 2026-11-14

### Fixed
- **A full bin showed as "Just docked / busy (code 16) — give it a few seconds,
  then retry."** iRobot 9xx `notReady 16` means *bin full*; 0.9.1 had guessed it
  was a post-dock transient. Live 960 on 2026-11-14: `phase=charge`,
  `notReady=16`, `bin.full=true`. The catalog now decodes 16 as
  "Bin full: empty the bin" with an empty-and-reseat next step, and a full bin
  (`bin === 'full'` or `notReady 16`) outranks every other notReady code in
  `ErrorDecoderService`, the client decoder (fallback for an older server) and the
  status hero ("Bin full" instead of "Charging — ready when you are"). A real
  `error` still wins. `notReady 2` no longer claims "Bin full" (now "Uneven ground").
- Bridge `needs_attention` is now also true when the bin reads full.
- Status hero: phase now wins over cycle, so a paused/stopped mission says
  "Paused", heading home says "Returning", and a mid-mission recharge
  (`cycle clean|quick`, `phase charge`) says "Recharging — heads back out on its
  own" instead of "Cleaning". The 960's `quick` cycle (its scheduled runs) now
  counts as a mission in the hero, app shell and mission stage.
- Status hero says "Offline" when the bridge or the robot's MQTT link is down,
  instead of "Idle and ready to clean".
- Error/hint copy calls the robot "Roomba", not "Alfred" (the OpenClaw assistant).
- Bridge and wifi-helper versions synced to 0.12.4 (preflight G01 was failing).

### Added
- After a full bin clears, the hero says "Bin emptied — ready to clean. Press
  Clean to start." until a clean starts, the bin fills again, or 15 minutes pass.

## [0.12.4] - 2026-10-05

### Changed
- Supports Nextcloud 35 (`max-version="35"`); verified on 35.0.1.

## [0.12.3] - 2026-09-28

### Fixed

- **Bin-full notification spam** — the "already notified" latch lived in PHP
  `static` memory, which resets every cron process, so every recipient got a
  new "bin full" notification every 5 minutes while the bin stayed full
  (7,513 since 08-03). Bin-full and low-battery now fire once per episode, on
  the confirmed rising edge judged from stored telemetry samples (two
  consecutive readings), and re-arm when the condition clears.
- **Low battery while charging** — no longer raised when the robot is docked
  and charging (`phase = charge`).
- **Duplicate mission-complete** — the telemetry sampler and the bridge
  journal both notified for the same run; the first to report an end within
  15 minutes of the last notified one now wins.
- `make run-phpunit` always runs in `php:8.2-cli` (host `php` may be a stub).

## [0.12.2] - 2026-08-03

### Fixed
- App icon redrawn as single-ink `currentColor` robot-vac silhouette for Nextcloud nav/Settings tinting


## [0.12.1] - 2026-08-03

App Store readiness: uninstall cleanup, packaging pipeline, public-API
hardening, and generic Roomba defaults (OpenClaw “Alfred” remains optional
branding in docs / Talk integration only).

### Added

- **Uninstall cleanup** — `UninstallCleanupListener` drops `nc_roomba_*` tables
  and `deleteAppValues` on `AppUninstallEvent`.
- **App Store packaging** — `make appstore` / `appstore-sign`,
  `.github/workflows/release.yml`, and multi-arch
  `ghcr.io/vdroners/nc-roomba-bridge` via `.github/workflows/docker-bridge.yml`.
- **Stranger install path** — root `INSTALL.md`, `.env.example`, and compose
  defaulting to the published GHCR bridge image; wifi-helper paths/iface are
  parameterized (no hardcoded lab paths).
- **info.xml** — nested user/admin documentation, screenshot URL placeholders,
  privacy language in the description (local MQTT only after onboard).

### Changed

- **Alert-log confinement** — replaced private `\OC::$configDir` with
  `IConfig` `datadirectory` / `appdata_<instanceid>` roots.
- **Default robot display name** — fallback `'Alfred'` → `'Roomba'` in PHP,
  Vue onboarding, bridge mock, and Notifier.
- Default compose discover subnet example is generic (`192.168.1.0/24`).

## [0.12.0] - 2026-08-03


Alfred household ops polish (Phase 3): honest Soft-AP onboarding, schedule
write confirmation, capability-gated settings, and mission footprint replay in
History.

### Added

- **Soft-AP diagnose endpoint** — `POST /wifi/softap/diagnose` on the wifi-helper
  reports link, client IP, ARP, ping, and TCP :8883 with a `beacon_only`
  classification for the 960 silence case.
- **Mission map replay** — `missions.map_json` stores `pose_trail` +
  `covered_cells` at mission end; History detail renders the frozen footprint.
- **Schedule write confirmation** — bridge readbacks `getWeek` after `setWeek`
  and surfaces `confirmed` through PHP to the Settings UI (mirrors preferences).

### Changed

- **Admin onboarding** — hold-HOME / Auto discover is the default open path;
  factory Soft-AP wizard is demoted to a collapsed Advanced block.
- **Settings** — schedule editor and individual preference controls hide when
  `state.capabilities` reports the robot does not support them.
- **Soft-AP errors** — `waitSoftApReady` distinguishes not-associated vs
  associated-but-silent (960 beacon-only) with operator-facing guidance.

### Removed

- Spot command mention from SetupWizard done step (Spot is not supported).

## [0.11.0] - 2026-08-03

Nextcloud was upgraded to 34.0.2 on PHP 8.5 partway through this work; the
compatibility items below came out of that and are the reason for the version
bump landing when it did.

### Fixed

- **A stale dependency cap put the entire instance into maintenance mode.**
  `info.xml` declared `<php max-version="8.4">`; the Nextcloud image moved to PHP
  8.5 on 2026-07-30. `occ upgrade` re-validates an app's dependencies on every
  version bump, so the next bump failed its own check and left **every app and
  every user** in maintenance mode over a constraint about a runtime we do not
  control. The PHP upper bound is gone in both this app and nc-litter (which
  carried the identical landmine, unfired), matching nc_gcs, which never had one.
  A new preflight gate fails on any PHP cap and warns when the Nextcloud cap only
  equals the running major — as it does now at 34, meaning the next Nextcloud
  major would silently disable the app.
- **NC 34 / PHP 8.5 deprecations in our own code**, firing on essentially every
  request: `Notifier::prepare()` threw `\InvalidArgumentException`, which NC 34
  deprecates in favour of `UnknownNotificationException` (252 occurrences across
  the two apps), and `curl_close()` has been a no-op since PHP 8.0 and is
  deprecated in 8.5. Both fixed in both apps. The PHP suite now also runs against
  8.5, not only the 8.2 image, since that is what actually serves requests.
- **Cleaning preferences appeared not to save.** Reported and "fixed" twice
  before (0.7.2, 0.7.3); both were in the UI, which is why it kept coming back.
  The write was never the problem — verified against the real robot, one-pass
  lands and sticks within two seconds. **The response was lying.**
  `dorita980.getPreferences()` does not fetch anything: it resolves as soon as
  five always-present keys exist in its own accumulated cache and returns that
  cache. A write publishes a delta but does not update it — only the robot's next
  state publish does. So the read straight after a write returned the
  *pre-change* values, `#refresh` merged them over the delta just applied, and
  the app dutifully painted the old setting back as though the robot had
  confirmed it.
  Now: a just-written preference is shielded from a stale refresh for a bounded
  window (narrow on purpose — a blanket "local wins" would also mask a genuine
  rejection), the bridge waits for the robot to echo the change, and the response
  carries `confirmed`, so Settings says "Alfred confirmed the new preferences"
  versus "sent — not confirmed yet" instead of silently reverting.
- **Achievement streaks were capped at 50 and could go backwards.** The metrics
  are computed over whatever `/api/missions` returns and the client sent no
  `limit`, so the endpoint default of 50 applied: `activeDays` could never exceed
  50 and *decreased* as older rows fell off the page. Nothing is persisted, so an
  unlocked streak badge genuinely disappeared.
- **Active days were bucketed by UTC**, so a 17:00 clean in a negative-offset
  install counted as the next day. Now bucketed by the robot's local wall clock,
  which immediately corrected this install from 2 active days to 3.
- **Sure-Footed showed a full progress bar while locked**, reading "925 / 50" at
  100%. Its `gate` replaces the `metric >= goal` test entirely, so `metric`/`goal`
  only feed the bar — and they pointed at run hours, describing a condition the
  badge does not use. The bar now tracks the stuck-rate it actually gates on.
- **"First Sweep" claimed something it cannot know** — "Completed the very first
  cleaning mission", while reading the *lifetime* odometer. Alfred arrived with
  ~1,800 missions behind him and this app never witnessed a first. Reworded.

### Added

- **Four achievements that are actually earned** (26 → 30). Every existing badge
  scores off the robot's lifetime odometer, so 16 of the 26 unlocked the day the
  app was installed. These score from the install baseline recorded in 0.10.0, or
  from missions this app genuinely observed, so the wall moves:
  - **The Long Game** ⌛ — a single mission of twenty-five minutes or more, using
    per-mission duration, which exists only because 0.10.0 began recording it.
  - **Under New Management** 🗝️ — ten missions since Nextcloud began keeping the
    books; the robot's counter minus its value at install.
  - **No Complaints** 🎩 — ten recorded missions in a row without a fault. A
    *streak*, unlike `perfectionist`, whose metric is floored by a counter this
    robot has not moved in 1,800 missions.
  - **Night Porter** 🌙 — a mission started between ten at night and six in the
    morning, in local time. Earned by choice rather than by grinding, which none
    of the other twenty-nine are.
- `mission_baseline_json` is finally read by something. The 0.10.0 repair step
  recorded it so achievements could "score from a known point"; nothing ever
  consumed it. It is now in the page bootstrap and feeds the metrics, falling
  back to recorded rows on installs that have no baseline.

## [0.10.2] - 2026-08-02

Reported as "battery percent and other data missing on the Dashboard". The
readings were blank because Nextcloud had lost its network route to the bridge —
and reviewing the live deployment turned up two more real defects.

### Fixed

- **The Dashboard showed blank readings because `cloud_app` had silently lost
  its bridge network attachment.** The containers were recreated the day before;
  `docker network connect` does not survive a recreate and the cloud stack's
  compose file does not declare the app networks, so Nextcloud was cut off from
  the robot for roughly a day. The bridge was fine throughout (battery 100,
  rssi −31) and `cloud_cron` kept sampling, so telemetry and History kept
  recording — only the GUI was blind. Healed, and the ops container-watchdog now
  re-attaches both `cloud_app` and `cloud_cron` to `nc-roomba-net` and
  `nc-litter-net` every five minutes and raises an alert when it has to, so the
  gap can never again last more than one watchdog cycle.
- **The app said nothing while it was cut off.** It rendered empty battery, bin,
  Wi-Fi and phase tiles, which reads as "the robot has no data" rather than "the
  app has lost its connection" — the only mention of "unreachable" lived inside
  the Connection health drawer, which you have to open on purpose. There is now
  a banner on every tab when `connection_health.bridge_ok` is false, naming the
  likely cause and the fix. Deliberately keyed off `bridge_ok` rather than off
  missing readings, because an idle robot legitimately reports nulls and a
  banner that cries wolf is worse than none.
- **Every mission was being recorded twice.** The bridge journals the instant a
  cycle stops, but the robot bumps its lifetime counter a moment later, so a
  bridge row reads `n_mssn_start == n_mssn_end` and fell outside the range the
  odometer reconciler checks. It concluded the run was unaccounted for and filed
  a duplicate — and the sampler added a third. An authoritative bridge record now
  supersedes any sampled or inferred row covering the same window (matched on
  time overlap, since the three recorders disagree about boundaries by minutes),
  and the odometer path will not invent a row when one already covers the period.
  Four bogus rows removed from the live database.
- **A docking manoeuvre was filed as a completed clean.** The robot reports
  non-cleaning errands as a `cycle` too — `dock`, `evac`, `train` — and the
  running test had been widened to "anything but none" in order to catch `quick`.
  Both the bridge and the PHP ingest now recognise only real cleaning cycles.
## [0.10.1] - 2026-07-31

### Fixed

- **The Dashboard wasted about a third of the screen, and the Lifetime card sat
  stranded in it.** Three things compounded:
  - `.nc-roomba-map__svg` is `aspect-ratio: 1/1; width: 100%`, which is right on
    the Location view where the map owns the page. Inside the mission stage it
    sits in a full-width slot, so on a 1600px screen it rendered an **874×874
    square** and drove the stage to 1230px tall — against a 132px timeline
    beside it, leaving roughly 1100px of empty right-hand column. The stage
    mini-map is now height-capped and letterboxes via `preserveAspectRatio`, so
    the footprint keeps its proportions and loses only the dead space.
  - With the stage that tall, grid auto-placement pushed **Lifetime onto a row of
    its own** — a 448px card with 909px of empty grid next to it. The stage now
    spans two rows so Timeline and Lifetime stack beside it in the right-hand
    column. Deliberately `grid-row: span 2` rather than fixed row numbers,
    because the error banner above is conditional and would shift any hard index.
  - Right-column cards are `align-self: start`, so a short Timeline no longer
    stretches into a mostly-empty tall box.

  Measured at 1600px: page height **2257px → 1181px**, grid fill 63% → 85%, and
  the mini-map 874px → 242px. Verified at 1600/1280/760 with no new clipping and
  no horizontal scroll; the single-column mobile layout is untouched.

## [0.10.0] - 2026-07-31

Mission History has never worked in any released version. Fixing the reported
symptom turned into a full audit — three parallel adversarial passes over the
backend, the bridge and the GUI, checked against the real robot — which found
two blockers, a safety hazard, eleven majors and a long tail. nc-litter was
cloned from this codebase, and nine of the ten bugs recently fixed there were
still present here in the parent.

Plan: [`docs/plans/nc-roomba-v0.10-history-and-audit.md`](docs/plans/nc-roomba-v0.10-history-and-audit.md)

### Fixed — mission History

- **History never recorded anything, since the initial commit.**
  `TelemetrySampleJob` passed the bridge's response *envelope* into
  `MissionService::ingestState()`, which expects the unwrapped DTO. `/state`
  answers `{ok, needs_attention, state:{…}}`, so `phase`, `cycle` and
  `battery_pct` were all read off the wrapper where they do not exist: `$phase`
  became `''`, `$cycle` fell to its `?? 'none'` default, the "is a mission
  running?" test was permanently false, and **no mission row was ever created**.
  Every mission notification and Activity entry lived behind the same dead
  branch. The database showed it plainly — 0 missions, 0 phase events, and 521
  telemetry rows with every meaningful column NULL. Nothing warned, because the
  envelope *is* a valid array. The unwrap now lives in `BridgeClient::getState()`
  so no caller can get it wrong again.
- **The cron container could not reach the bridge at all.** Background jobs run
  in `cloud_cron`, but `bridge-up` only attached `cloud_app`, so
  `nc_roomba_bridge` was NO_DNS from the one container that needed it. The same
  omission was silently breaking nc-litter. `bridge-up` now attaches both, and
  `make bridge-net-check` fails loudly if a required container cannot reach the
  bridge.
- **The sampler's guard could not detect a wrong-shaped payload** (`is_array()`
  is true of the envelope). It now checks for a field every real DTO carries and
  logs an error rather than recording empty samples, and a bridge it cannot
  reach is a warning instead of a debug line.
- **Missions are no longer reconstructed from cron sampling alone.** Measured
  gaps on this install run to a median of 15 minutes and a maximum of 110,
  against a 28-minute average mission, so short runs vanished entirely. Three
  layers now: the bridge journals every completed mission with the exact MQTT
  timings and Nextcloud drains it; the robot's own lifetime counter catches runs
  neither side witnessed; and sampling continues as before. Rows record which
  path produced them, so an unobserved mission is never dressed up as a measured
  one.
- **A running mission was missed when the robot reported `cycle: "quick"`** — the
  check only accepted `clean` and `spot`, and survived on the phase check alone.
- **History would have shown "0 sq ft" for every mission.** This 960 reports
  `sqft` and `mssnM` as 0; the bridge derives estimates for exactly that reason
  and the ingest ignored them.
- The pose trail began each mission with the *previous* mission's final pose
  (still sitting in the merged raw state), drawing a phantom line across the map
  and adding a stray covered cell that inflated the area estimate.
- Reading the last phase event loaded every phase row of the mission, on every
  telemetry sample.

### Fixed — safety

- **`tools/roomba-live-gates.sh` was destructive against production.** It read
  `ROOMBA_MOCK`, echoed it, and never used it in a conditional — while defaulting
  to the live bridge. `make gate-live` would have started a real cleaning mission
  and overwritten the robot's weekly schedule. Mocked-ness is now read from the
  bridge itself and every mutating gate is skipped unless the bridge really is a
  mock, or the operator opts in explicitly.

### Fixed — security

- **`/api/alfred/alerts` had no permission check** — the only such route of 23,
  so all ~130 users on this instance could read the operator alert feed. Its
  admin-configured log path is also now confined to the Nextcloud config and data
  trees, and tail-read instead of slurped, closing an admin-parameterised
  arbitrary-file read.
- **Robot-scoped routes answered for robots that do not exist.**
  `GET /api/robots/999/state` returned HTTP 200 with the real robot's live
  telemetry relabelled, and an action on a bogus id would have commanded the real
  robot and filed the audit row under it. `connectTest()` and `upsertRobot()`
  silently fell back to — and could overwrite — the primary robot.
- **`AdminSecretCrypto::decrypt()` returned the ciphertext on failure.** After a
  Nextcloud `secret` rotation the bridge would have been handed `enc:v1:…` as the
  MQTT password and the operator told to physically re-onboard a robot whose
  credentials were fine; the same value would have been pushed to the robot's
  `wlcfg.pass` over Soft-AP. It now throws, and callers say what actually
  happened.
- **A retention of 0 deleted everything.** The cutoff came out one second in the
  *future*, so a prune took every mission, sample and audit row including ones
  written moments earlier — and 0 is what an admin types meaning "keep forever".
  Retention of 0 now keeps everything, the cutoff can never come within an hour
  of now, telemetry belonging to retained or open missions is protected, and the
  batch caps are consistent (previously the mission scan stopped at 10 000 while
  the deletes did not, orphaning phase events).
- **The Soft-AP provision reported success it had not verified**, and saved the
  fabricated credentials over the working ones.
- **The wifi-helper failed open**: a missing env file silently left a root HTTP
  service, able to reconfigure the host's Wi-Fi, unauthenticated on the LAN. It
  now refuses to start without a token, binds loopback by default, compares in
  constant time, and no longer accepts the token from the query string.
- **The robot's MQTT password was served from the Soft-AP status endpoint** for
  the lifetime of the process.

### Fixed — correctness

- **The SSE route was broken four ways**: the body was written before the headers
  (so the Content-Type stayed `text/html` and browsers refused the stream, with
  eleven "headers already sent" warnings per request), the frame was built with
  single quotes so `\n` reached the wire as a literal backslash-n, every call
  pinned an Apache worker for ~25 seconds before timing out, and it could deliver
  two different DTO shapes in one stream. It is now a single well-formed enriched
  frame with a `retry:` hint.
- **`spot` never worked.** dorita980 implements neither `spot` nor `cleanSpot`,
  so the real robot answered 501 every time — while the mock implemented it and
  the test that named the invariant asserted only that the candidate list was
  non-empty. Removed from the action set, the API and the README.
- Pagination reported the size of the page just fetched as the total.

### Fixed — interface

- **Labels were clipped.** Nextcloud's `core/css/server.css` forces a fixed 130px
  width and `nowrap` on a bare `dt`; the app compensated in exactly one place out
  of the ten tiles that clip. Replaced with one app-wide reset.
- The store replaced state wholesale rather than merging, so a partial frame
  blanked rendered fields; a single normal EventSource close abandoned SSE
  permanently; and a failed command's error was wiped by the next 3-second poll.
- **A stylesheet was injected into every Nextcloud page** — Files, Talk,
  Settings, all of them — from `boot()`. It was a near byte-copy of the NC-GCS
  theme, declared 62 `--nc-gcs-*` tokens this app never reads, and collided with
  nc-litter over a shared `:root` variable. Deleted.
- Accent contrast on the light theme (the active one here) has been corrected.

### Added

- Persisted mission journal in the bridge (`GET /missions?since=`), surviving
  container rebuilds, with idempotent draining and automatic re-sync if the
  journal is ever reset.
- A lifetime baseline is recorded at first run, so stats and streak achievements
  score from a known point rather than against a robot with 1,803 missions
  behind it. A repair step purged the 518 empty telemetry rows the ingest bug
  produced.
- **The Alfred monitors are actually scheduled now.** Both this app's and
  nc-litter's monitor scripts existed but nothing ever ran them, so the in-app
  alert card was permanently empty and no proactive Talk alert had ever been
  sent. Both now run on the same five-minute timer pattern as the other Alfred
  jobs.
- Tests bound to reality rather than to the code's assumptions — which is why
  all of the above survived a green suite. There was no test of `BridgeClient`,
  none of `MissionService`, and none of either background job. Added: a
  regression that fails on the envelope shape, an action test that reads the
  *installed* dorita980 source and fails both if a command we advertise is
  missing and if `spot` ever becomes available, the retention arithmetic pinned
  directly, and journal tests for restart, corruption and repeated draining.
  Suites: phpunit 15 → 37, bridge 28 → 36, wifi-helper 8 → 23, vitest 42 → 47.

## [0.9.1] - 2026-07-26

### Fixed

- **`Not ready 15` looked like an error after docking.** The robot briefly
  reports `notReady 15` (and similar) while it settles onto the dock and starts
  charging; the code wasn't in the catalog, so the app showed a scary "No
  catalog entry" message. Added entries for 15 / 16 / 31 (charging / just-docked
  / docked-and-charging) with reassuring copy, and reworded the generic
  unknown-code fallback to explain it's a benign transient that clears itself.

### Added

- **Twelve more achievements** (14 → 26): higher mission/run-hour/area tiers
  (Half Century, Old Faithful, Household Legend, The Full Work Week, Master of
  the House, Square Shooter, Ballpark Figure) plus playful wear-counter
  milestones (Scrub Life, Cliff Daredevil, Featherweight Feet, The Perfectionist,
  Clockwork Butler) — all derived from real robot counters.

## [0.9.0] - 2026-07-26

### Added

- **Live cleaning footprint / floor map.** The bridge now accumulates a
  mission-scoped pose trail + a 25 cm covered-cell grid (reset on each new
  mission) and emits `pose_trail` / `covered_cells` in the DTO. The Location map
  and Dashboard mission stage render a **swept-area footprint** (translucent
  cells, brighter where the robot dwelled/re-passed — often walls/edges), the
  crisp path, and the robot marker — built entirely from the robot's live pose.
- **Derived coverage + duration.** The 960 reports `sqft`/`mssn_m` as 0 live, so
  the bridge derives `mission_m_est` (from `started_at`) and `sqft_est` (unique
  swept-cell area); the UI shows them labelled "est." when the robot's own value
  is absent.

### Fixed

- **Map heading was wrong.** The marker used `rotate(theta)` while the Y axis is
  flipped; corrected to `rotate(-theta - 90)` so the cone points along travel.
- **Map position barely moved.** Replaced the fixed `±500 cm` viewBox with one
  that **auto-fits** the dock + trail + current pose, so real motion fills the
  frame.
- **Mission-stage metric labels/values clipped.** `dt` letter-spacing reduced +
  wrap; `dd` uses a fluid `clamp()` font size and the box clips internally, so
  long values (now with "est.") scale down instead of overflowing.

### Changed

- **Denser dashboard layout.** On wide screens the dashboard fills the width
  (container up to 1400px) with a 12-column grid — hero + controls on top, the
  large mission stage beside a timeline/lifetime rail — instead of a single
  narrow column with big empty margins. Single column on phones.
- Location copy is explicit that the 960 doesn't publish a full carpet/room map
  over the local API (that would need the iRobot cloud) — the footprint is the
  honest, robot-reported coverage, not a fabricated map.

## [0.8.0] - 2026-07-26

### Added

- **OpenClaw "Alfred" integration (optional, off by default).** Two-way:
  - Alfred (the household/ops agent) can drive the robot from Nextcloud Talk —
    `@alfred roomba status | clean | spot | pause | resume | dock | find | stop`
    — via a new OpenClaw `roomba` skill (SKILL.md + `roomba-dispatch-exec.sh`,
    `roomba-talk-fast-path.sh`, `roomba-monitor.sh`, `load-roomba-env.sh`).
    Commands route through the app's PHP API as the `alfred` operator, so the
    operator ACL and command-audit log govern them (no bridge bypass).
  - A `roomba-monitor` posts `[roomba]` mission/bin alerts to the family Talk
    room and appends them to a rolling tail.
  - **In-app surface:** a Dashboard **"Ask Alfred"** card (`AlfredPanel.vue`)
    that links to the Talk room, shows example commands, and mirrors the recent
    alerts. Gated behind a new **Admin → Alfred assistant** toggle
    (`alfred_enabled` / `alfred_talk_room` appconfig); a read-only
    `/api/alfred/alerts` endpoint feeds the mirror.
  - Everything is off unless both `ROOMBA_ENABLED=1` (OpenClaw) and
    `alfred_enabled` (app) are set. The robot and its "Alfred" name now share
    one assistant identity.

## [0.7.3] - 2026-07-26

### Fixed

- **Cleaning-preference changes snapped back to Auto and didn't stick.** Two
  causes: (1) `SettingsController::setPreferences` returned the robot's confirmed
  block under a `body` wrapper while the client (and `getPreferences`) expected
  it under `preferences`, so the save response deserialized to defaults; and
  (2) the Settings view's watcher re-applied `store.preferences` on every live
  poll, overwriting an unsaved selection before the operator could Save. The
  controller now returns the same `preferences` shape as `getPreferences`, and
  the watcher only adopts robot values when there are no unsaved edits. (The
  write always did reach the robot — it just takes a second to echo back.)

## [0.7.2] - 2026-07-26

### Fixed

- **Cleaning preferences didn't reflect the robot's current settings** and
  toggling a radio showed no selection. The carpet-boost / cleaning-passes radio
  groups were bound with `:checked`, but `NcCheckboxRadioSwitch` (v8) derives a
  radio's checked state from `model-value === value` when a `value` is set,
  ignoring `checked`. Switched the two radio groups to
  `:model-value` / `@update:model-value`; the plain edge-clean / always-finish
  switches (no `value`) correctly keep `:checked`.

## [0.7.1] - 2026-07-26

### Changed

- Visual polish on the 0.7.0 revamp: the battery ring now shows the percentage
  in its centre (a ⚡ while calibrating); the status pill's dot gently pulses
  while cleaning; pill/stage state colours fully use the shared tokens; and the
  dashboard's remaining ad-hoc corner radii were migrated to the radius scale.
- Added a consistent keyboard **focus-visible** ring to the app's custom
  interactive surfaces (history rows, achievement tiles, chip buttons).

## [0.7.0] - 2026-07-26

### Added

- **Dashboard data-visualization.** The hero's flat facts are now compact
  gauges driven by real telemetry: an SVG **battery ring** (level-coloured,
  charge-aware), **Wi-Fi signal bars** from the RSSI buckets, and a **bin fill
  glyph**. LifetimeStats gains a **mission success-rate donut**. Pure helpers
  `signalBars()` / `batteryLevel()` in `format.js`, unit-tested.
- **Iconified controls.** ControlPad buttons now carry leading glyphs
  (Clean/Spot/Pause/Resume/Dock/Find/Stop) via `NcIconSvgWrapper` + inline
  MDI-style paths — no new dependency.

### Changed

- **Design-token layer + elevation.** Added systematic radius, spacing,
  elevation (`--nc-roomba-shadow-sm/md/lg` + a brass `--…-glow`), state-colour
  and motion tokens; panels and cards now have real depth and a hairline
  highlight, interactive rows/tiles lift on hover, and the mission stage gets a
  brass glow while cleaning. Hardcoded pause/dock/fault colours were promoted to
  tokens so light theme holds up.
- **Gentle entrance motion** for dashboard panels (staggered rise), all
  `prefers-reduced-motion` aware.

### Fixed

- Removed a dead teal `:root` accent override in `nc-roomba-theme.css` that was
  always shadowed by the brass accent — the butler palette is now unambiguous.

## [0.6.0] - 2026-07-25

### Added

- **Achievements.** A butler-themed, purely-derived achievement wall (no new DB)
  computed live from the robot's own counters via `src/utils/achievements.js` —
  mission, run-hour, area, reliability and streak tiers with progress bars on the
  ones still locked, plus a "New!" tag for freshly-earned badges. Shown on
  History with an unlocked/total teaser on the Dashboard. Unit-tested against a
  veteran unit's counters.
- **Dashboard "at a glance" hero (`StatusHero.vue`).** A single card up top with
  a Ready / Cleaning / Charging / Returning / Attention status pill plus battery,
  bin, Wi-Fi and next-scheduled-clean — answering "is the robot OK and what is it
  doing" without scanning five widgets.
- **History lifetime band + inviting empty state.** History now leads with the
  robot's lifetime totals (missions, run time, area, success rate) so it is
  informative before any mission is recorded, and the empty state explains what
  will appear and offers a **Clean now** button instead of a dead end.

### Changed

- **Dashboard reorganized into three zones** — at-a-glance hero → controls + live
  theater (with the error alert folded in beside the controls) → activity +
  lifetime/health — so the page reads glance → act → review. Maintenance
  advisories are demoted to the bottom and only render when there are hints.
- Lifetime stats + the model/firmware identity card were extracted into a shared
  `LifetimeStats.vue` reused by both the Dashboard and History (previously buried
  in the Maintenance panel).
- **History mission rows are now visual cards** — outcome badge (Complete /
  Error / In progress), relative date ("Today 14:20"), duration and coverage —
  instead of a plain `#id · cycle` line.

## [0.5.2] - 2026-07-25

### Changed

- **Operator Settings tab no longer carries admin-only tools.** Robot Auto-
  discover, hold-HOME onboarding and data-retention prune were duplicated in the
  operator Settings view; they now live solely in Administration → NC Roomba
  (where they already existed). Settings keeps the schedule and cleaning
  preferences and points admins to the admin page for the rest.

### Fixed

- More clipping hardening: list titles/meta (long BLID/IP strings) now wrap
  with `overflow-wrap` instead of overflowing their row.

## [0.5.1] - 2026-07-25

### Fixed

- **UI felt frozen and needed a manual browser refresh.** SSE can stay "open"
  behind a buffering proxy while no frames actually arrive. The store now runs a
  slow background poll (6 s) alongside SSE as a safety net, drops to a faster
  3 s poll the moment SSE errors (was: only after 2 failures), and refreshes
  immediately when the tab regains focus/visibility. Data stays live without a
  reload.
- **Labels and values clipped out of their boxes.** Status-strip chips forced a
  single line with no overflow handling, and stat / mission-metric values had no
  wrapping. Chips now cap to the row width and wrap long labels; stat and metric
  values wrap (`overflow-wrap` + `min-width:0`) instead of spilling past their
  borders (e.g. firmware strings, large coverage numbers).

## [0.5.0] - 2026-07-25

### Fixed

- **App tabs could not be scrolled** — the main content region was a flex child
  with no `overflow-y`, so anything below the fold was unreachable. The shell now
  bounds its height and `.nc-roomba-main` owns a real scroll region
  (`overflow-y:auto; min-height:0`); the status strip and nav stay pinned above.
- **Battery showed a red 0% while charging.** A freshly power-cycled robot
  reports `batPct: 0` until the BMS recalibrates over the first charge cycle.
  `batteryLabel`/`batteryClass` are now phase-aware: 0% during `charge` renders
  as a neutral "Charging…" instead of a critical reading (normal buckets
  unchanged when a real percentage is reported).

### Added

- **Dock / ready chip** in the status strip decoding phase + `not_ready` into
  "On dock / Off dock / Not ready" instead of a raw bitfield.
- **Charging-calibration hint** on the mission stage explaining the 0%-while-
  charging behavior so it does not read as a fault.
- **"About the robot" identity card** and richer lifetime stats in Maintenance:
  model (`sku`), firmware (`software_version`), mission success rate, average
  mission length, and cliff-pick / panic counts — all from data the robot
  already reports.

### Changed

- **Onboarding hardened for repeatable setup.** `onboard()` now names the robot
  from the value it reports (`robotname`) instead of hardcoding "Alfred", stores
  its model `sku`, and maps get-password failures to actionable messages
  (not-in-onboarding → hold HOME; ECONNREFUSED → close the iRobot app;
  unreachable → check Wi-Fi/IP) rather than a generic `get_password_failed`.

## [0.4.0] - 2026-07-25

### Changed

- **Onboarding guidance reordered around what actually works.** Live onboarding
  of a Roomba 960 (Alfred) showed the Soft-AP factory path is unreliable on the
  960 — it associates at Wi-Fi L2 but often serves no setup service (no DHCP /
  MQTT at `192.168.10.1`), even after factory reset. The reliable, app-free
  route is: get the robot on Wi-Fi (iRobot app once, if needed), then
  **hold HOME → Retrieve credentials** over the LAN. The admin page now opens
  and leads with Auto-discover + hold-HOME (a success NoteCard), and the Soft-AP
  wizard is labelled a fallback.
- `docs/OPERATOR.md` leads with the hold-HOME LAN takeover; Soft-AP is the
  fallback with the 960 setup-service caveat and full-minute battery-pull
  recovery. Added a troubleshooting row for `battery 0 / not_ready 15` = robot
  off the dock (not a connection fault) and for the 960 "gateway never
  responded" Soft-AP case.

### Added

- `docs/REVIEW.md` — a plain-language tour of every improvement (0.1.0 → 0.4.0),
  Alfred's current live state, and how to review the app yourself.
- SetupWizard shows the 960 Soft-AP caveat + battery-pull tip and points to the
  hold-HOME path when the robot is already on Wi-Fi.
- Documented `.env` `BLID` / `PASSWORD` / `ROBOT_IP` as the headless
  auto-reconnect persistence for the bridge (verified across a container
  recreate).

## [0.3.2] - 2026-07-25

### Fixed

- Soft-AP join reported success without actually associating: `iw connect` returns
  as soon as the request is queued, so the link could stay `NO-CARRIER` while the
  helper went on to assign the static IP and ping the gateway. `joinSoftAp` now
  calls a new `waitAssociated()` that polls `iw dev <iface> link` for the real
  "Connected to" carrier before proceeding, and disconnects + retries on failure.
  Verified live against a Roomba 960 Soft-AP: association is now solid (was 0%).
- Host Wi-Fi regulatory domain was left at the unset `country 00`, which throttles
  channel-1 TX power enough that association to a weak open Soft-AP can silently
  fail. `ensureRadioUp()` now runs `iw reg set US` (override via
  `ROOMBA_WIFI_REGDOM`) and disables power-save for the short-lived Soft-AP session.

### Added

- Request-level logging in the Wi-Fi helper (`--> METHOD /path` / `<-- ... status
  ms`, body never logged since it carries the home Wi-Fi password) so live Soft-AP
  attempts are debuggable from `journalctl -u nc-roomba-wifi-helper`.

## [0.3.1] - 2026-07-25

### Fixed

- Wi-Fi scanning returned zero networks after any Soft-AP session: `leaveSoftAp`
  handed the radio back to NetworkManager while the link was down, and every later
  `nmcli device wifi list` came back empty. The helper now restores managed + up on
  leave, and `ensureRadioUp()` runs before every scan and join with a 3-pass retry.
- `joinSoftAp` only computed a centre frequency for channel 1, so a Soft-AP on any
  other channel was passed to `iw` with no frequency hint. Added `channelToFreq`.
- Soft-AP discovery only matched `Roomba-<BLID>`; Braava and some newer units
  advertise `iRobot-<BLID>`. Both prefixes are now accepted for scan and BLID parse.
- `authExchangePacket` wrote the MQTT remaining-length as a single byte, which
  corrupts the packet above 127 bytes. Now uses proper varint encoding.
- Post-provision LAN discovery fell back to `candidates[0]` when no BLID matched,
  which could target a different robot. It now requires a BLID match or a lone
  candidate, and polls 4 times (robots take 15-60 s to join home Wi-Fi).

### Added

- `occ nc_roomba:home-wifi` to show or seed the home Wi-Fi SSID / passphrase /
  timezone / country headlessly; the passphrase is encrypted at rest as the admin
  UI would store it.
- `home_wifi_password` listed in `AdminSecretCrypto::SECRET_KEYS`.

## [0.3.0] - 2026-07-25

### Added

- **Factory Soft-AP setup wizard** in Administration → NC Roomba (name, home Wi‑Fi,
  Soft-AP scan, provision, LAN connect)
- Host service `nc-roomba-wifi-helper` (`wifi-helper/`) for Soft-AP join + kumy
  MQTT `wlcfg` provisioning without the iRobot app
- Bridge APIs `/onboard/softap-scan`, `/onboard/softap-provision`, `/onboard/softap-status`
- PHP admin routes `/api/admin/setup/softap*`; encrypted `home_wifi_password` appconfig
- Dogfood script `scripts/softap-dogfood.js` and plan
  `.cursor/plans/nc-roomba-softap-wizard-v0.3.md`

### Fixed

- Admin UI now recognizes `has_password` (was looking only for `password_set`)

### Changed

- Operator guide leads with Soft-AP factory path; hold-HOME is advanced fallback

## [0.2.0] - 2026-07-25

### Added

- Butler visual system (charcoal / brass / cream) and unique Roomba app icon
- **Mission stage** on the Dashboard — live phase animation, coverage / duration /
  battery / cycle metrics, optional pose mini-map
- Advanced Location map (dock origin, fading trail, heading cone) when pose exists;
  mission-theater fallback when it does not (e.g. Roomba 960)
- Production docs: `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, GitHub issue templates
- Checked-in plan `.cursor/plans/nc-roomba-butler-ui-v0.2.md`

### Changed

- Operator-facing copy uses the live robot display name (not hardcoded Alfred)
- App summary/description are multi-robot; Alfred remains the worked example in docs
- Dashboard is a Controls + MissionStage split; shell gains a cleaning atmosphere

## [0.1.2] - 2026-07-25

### Fixed

- **Bridge was unreachable from Nextcloud.** The default bridge URL used
  `nc-roomba-bridge` (hyphens) but the container/service resolves as
  `nc_roomba_bridge` (underscores), so every PHP → bridge call failed with
  `Could not resolve host`. Default fixed everywhere and a `nc-roomba-bridge`
  network alias added so previously-saved URLs keep working.
- **Live connection to fw2 robots (e.g. Roomba 960) failed silently.** Their
  old TLS stack lacks RFC 5746 secure renegotiation, which OpenSSL 3 (Node
  ≥ 17) refuses (`ERR_SSL_UNSAFE_LEGACY_RENEGOTIATION_DISABLED`). Added a
  `tls.connect` shim (`bridge/lib/tlsLegacy.js`) that enables
  `SSL_OP_LEGACY_SERVER_CONNECT` + a workable cipher/`SECLEVEL` for the
  robot's `:8883` endpoint only.
- **Bridge crash-loop on connect errors.** dorita980 v2 attaches an `error`
  listener that rethrows, turning a benign auth/reconnect error into an
  uncaught exception that restarted the container. The manager now strips that
  listener and handles errors itself.
- Bad-credentials (MQTT CONNACK code 5) now surfaces a clear message pointing
  the operator at **Retrieve credentials (hold HOME)** instead of being
  mislabeled as a session conflict.

### Changed

- `docker-compose.bridge.yml` reads a `.env` for `ROOMBA_MOCK` / `ROBOT_IP` /
  `ROOMBA_DISCOVER_SUBNETS` (real mode requires `ROOMBA_MOCK=0`).

## [0.1.1] - 2026-07-25

### Added

- Working **Auto discover** on Settings + Admin (UDP + :8883 LAN scan)
- Discover finds Alfred even when UDP broadcast is silent

### Changed

- Settings: cleaning preferences are real controls (carpet boost, pass count,
  edge clean, always finish) instead of a raw JSON dump, and the admin-only
  retention panel can preview *and* apply a prune


## [0.1.0] - 2026-07-25

### Added

- Initial NC Roomba Nextcloud app (`nc_roomba`) for Alfred (Roomba 960)
- Local MQTT bridge sidecar (`nc-roomba-bridge`) using dorita980
- Dashboard controls: clean, spot, pause, resume, stop, dock, find
- Status strip, error decoder, mission timeline, schedule week grid
- Maintenance hints, connection health drawer, NC theme inheritance
- Mission history from install, CSV/JSON export, retention prune
- `roomba-operators` group ACL, encrypted robot password at rest
- Notifications + Activity for complete / error / bin / battery
- Gate suite: `gate-preflight`, `gate-live`, `gate-gui`
