# Facebook Feed, Stories & Reels Blocker

> A [Vanguard Arts](https://vanguardarts.vip/) project

A Firefox extension that hides the Facebook **newsfeed**, **stories**, and
**reels**, and redirects dedicated reel/story pages back to a clean home page —
so Facebook stays usable (messages, groups, events, notifications) without the
infinite doomscroll.

[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0--only-blue.svg)](LICENSE)

## Download

- **Signed extension (standard Firefox):** attached to the latest release — [Releases](https://github.com/VanguardArts/facebook-feed-blocker/releases)
- **Latest release page:** <https://github.com/VanguardArts/facebook-feed-blocker/releases>

Grab `facebook-feed-blocker-<version>-signed.xpi` from the latest release, then
in Firefox go to `about:addons` → gear menu → **Install Add-on From File…** and
pick the file (or drag it onto a Firefox window).

> Firefox Add-ons marketplace: this extension is currently distributed as an
> **unlisted** (self-distributed) signed build, so it does not appear in
> addons.mozilla.org search results. The GitHub Releases page is the intended
> download location.

## What it blocks

- The main newsfeed column (current home-feed posts: `[aria-posinset]`, plus `role="feed"` / `data-pagelet` fallbacks)
- The stories tray and story/reel overlays
- Reels and short-video units, including inline ones inside the feed
- Navigation links pointing at `/reel/`, `/reels/`, `/stories/`, `/watch/`
- Direct visits to `/reel/`, `/reels/`, and `/stories/` pages (redirected home)

Hiding is done with a single injected CSS rule (`display:none !important`) that
matches Facebook's dynamically rendered posts, so content loaded *after*
navigation is hidden too. A small `MutationObserver` handles the "feed hidden"
note and reel/story URL redirects.

## Install

This is a **browser extension**, not a desktop application — it is distributed
as an XPI package that installs into Firefox (not through a system package
manager). There is no `.deb` / `.rpm` / Flatpak / AppImage.

### During development (temporary)

1. Open `about:debugging` in Firefox.
2. Click **This Firefox** → **Load Temporary Add-on…**.
3. Select `manifest.json` from this folder.

Temporary add-ons are removed when Firefox restarts.

### Permanent (unsigned, for personal use)

The self-hosted auto-update below requires a **signed** XPI to install in
release Firefox. For personal use without Mozilla signing:

1. Use Firefox **Developer Edition** or **Nightly**.
2. Open `about:config`, set `xpinstall.signatures.required = false`.
3. Load the extension, or install a built XPI directly.

### Permanent (signed — recommended)

Download the signed XPI from the [latest release](https://github.com/VanguardArts/facebook-feed-blocker/releases)
and install it via `about:addons` → gear → **Install Add-on From File…**.

The build is signed through [addons.mozilla.org](https://addons.mozilla.org/) as
an unlisted (self-distributed) extension. For a public marketplace listing, the
extension would need a separate *listed* submission and AMO review.

## Launch

Once installed, the extension is always active on `facebook.com`. There is no
separate "launch" step and no autostart entry — the toolbar button (`Feed
Blocker`) toggles blocking on or off, with changes applying immediately to open
Facebook tabs.

## Auto-updates (self-hosted)

> Note: the `gh-pages` deployment below (`updates.json` + unsigned `.xpi`) is
> the internal auto-update feed — not the user-facing download. Users should
> install the signed `.xpi` from the [latest release](https://github.com/VanguardArts/facebook-feed-blocker/releases).

The manifest declares a stable extension id and an `update_url`:

```json
"browser_specific_settings": {
  "gecko": {
    "id": "{7fef53ee-563e-4a99-8e95-bfb00feee49a}",
    "update_url": "https://vanguardarts.github.io/facebook-feed-blocker/updates.json"
  }
}
```

Firefox checks this HTTPS URL for a newer version and installs the referenced
`.xpi` automatically. The file format is:

```json
{
  "addons": {
    "{7fef53ee-563e-4a99-8e95-bfb00feee49a}": {
      "updates": [
        {
          "version": "1.1.0",
          "update_link": "https://vanguardarts.github.io/facebook-feed-blocker/facebook-feed-blocker-1.1.0.xpi"
        }
      ]
    }
  }
}
```

`scripts/build.sh` generates this automatically from `manifest.json`, so the
only thing you edit between releases is the `version` field.

### Publishing a release

1. Bump `"version"` in `manifest.json`.
2. Tag and push:

   ```bash
   git tag v1.1.0
   git push origin main --tags
   ```

The GitHub Actions workflow then builds the `.xpi` and `updates.json`, publishes
them to the `gh-pages` branch, signs the extension with AMO (when the
`AMO_JWT_ISSUER` / `AMO_JWT_SECRET` secrets are set), and creates a GitHub
Release with the **signed** `.xpi` attached.

### One-time Pages setup

1. **Settings → Pages** → **Source: Deploy from a branch** → **`gh-pages` / root**.
2. Confirm `https://vanguardarts.github.io/facebook-feed-blocker/updates.json` loads.

### Signing (required for release Firefox)

Release Firefox only installs XPI files signed by Mozilla. To sign:

```bash
web-ext sign \
  --api-key "$AMO_JWT_ISSUER" \
  --api-secret "$AMO_JWT_SECRET" \
  --channel unlisted
```

Store the two secrets in **Settings → Secrets and variables → Actions** as
`AMO_JWT_ISSUER` and `AMO_JWT_SECRET`. The `sign` job in the release workflow
already runs on `v*` tags and attaches the signed XPI to the GitHub Release.

## Building

Requires `zip` and `python3`:

```bash
bash scripts/build.sh
```

Produces `dist/facebook-feed-blocker-<version>.xpi` and `dist/updates.json`.

## Project layout

```
.
├── manifest.json          # extension manifest + id + update_url
├── content.js             # blocking engine (injected CSS + observer)
├── popup.html             # toolbar toggle UI
├── popup.js               # toggle logic
├── LICENSE                # GPL-3.0-only
├── scripts/
│   ├── build.sh           # builds .xpi + updates.json
│   └── sign.sh            # signs via addons.mozilla.org
└── .github/
    └── workflows/
        └── release.yml    # CI: build, publish Pages, create release
```

## License

GPL-3.0-only — see [LICENSE](LICENSE).
SPDX identifier: `GPL-3.0-only`.

## Support

Official site: <https://vanguardarts.vip/>.

Support is provided **only** via the contact form at
<https://vanguardarts.vip/contact>. There is no public support email address.
