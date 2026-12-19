# Facebook Feed, Stories & Reels Blocker

A Firefox extension that hides the Facebook **newsfeed**, **stories**, and
**reels**, and redirects dedicated reel/story pages back to a clean home page —
so Facebook stays usable (messages, groups, events, notifications) without the
infinite doomscroll.

## What it blocks

- The main newsfeed column (`[role="feed"]`)
- The stories tray and story/reel overlays
- Reels and short-video units, including inline ones inside the feed
- Navigation links pointing at `/reel/`, `/reels/`, `/stories/`, `/watch/`
- Direct visits to `/reel/`, `/reels/`, and `/stories/` pages (redirected home)

It works by running a `MutationObserver` that continuously re-scans the page,
so content that Facebook lazy-loads *after* navigation is hidden too.

## Install (during development)

1. Open `about:debugging` in Firefox.
2. Click **This Firefox** → **Load Temporary Add-on…**.
3. Select `manifest.json` from this folder.

Temporary add-ons are removed when Firefox restarts.

## Install (permanent, unsigned)

The self-hosted auto-update below still requires a **signed** XPI to install in
release Firefox. For personal use without Mozilla signing:

1. Use Firefox **Developer Edition** or **Nightly**.
2. Open `about:config`, set `xpinstall.signatures.required = false`.
3. Load the extension, or install a built XPI directly.

## Building

Requires `zip` and `python3`:

```bash
bash scripts/build.sh
```

This produces:

- `dist/facebook-feed-blocker-<version>.xpi` — the installable package
- `dist/updates.json` — the Firefox auto-update manifest

Both are placed in `dist/`, which the release workflow publishes to
[GitHub Pages](https://pages.github.com/).

## Auto-updates (self-hosted)

The manifest declares the extension id and an `update_url`:

```json
"browser_specific_settings": {
  "gecko": {
    "id": "facebook-feed-blocker@vanguardarts.org",
    "update_url": "https://vanguardarts.github.io/facebook-feed-blocker/updates.json"
  }
}
```

Firefox checks this HTTPS URL for a newer version and installs the referenced
`.xpi` automatically. The file format is:

```json
{
  "addons": {
    "facebook-feed-blocker@vanguardarts.org": {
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

The GitHub Actions workflow then:

- builds the `.xpi` and `updates.json`,
- publishes them to the `gh-pages` branch, and
- creates a GitHub Release with the `.xpi` attached.

### One-time Pages setup

After the first push, enable Pages for the repo:

1. **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Select the **gh-pages** branch, **/(root)**.
4. Wait for the site to publish, then confirm
   `https://vanguardarts.github.io/facebook-feed-blocker/updates.json` loads.

### Signing (required for release Firefox)

Release Firefox will only install XPI files signed by Mozilla. To sign:

```bash
web-ext sign \
  --api-key "$AMO_JWT_ISSUER" \
  --api-secret "$AMO_JWT_SECRET" \
  --channel unlisted
```

Store the two secrets in **Settings → Secrets and variables → Actions** as
`AMO_JWT_ISSUER` and `AMO_JWT_SECRET`, then extend the workflow to run `web-ext
sign` and publish the signed artifact instead of the unsigned one. Without
signing, use Developer Edition / Nightly with
`xpinstall.signatures.required = false`.

## Project layout

```
.
├── manifest.json          # extension manifest + id + update_url
├── content.js             # blocking engine (MutationObserver)
├── popup.html             # toolbar toggle UI
├── popup.js               # toggle logic
├── scripts/
│   └── build.sh           # builds .xpi + updates.json
└── .github/
    └── workflows/
        └── release.yml    # CI: build, publish Pages, create release
```

## License

Provided as-is for personal use.
