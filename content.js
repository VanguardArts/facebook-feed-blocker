/*
 * Facebook Feed, Stories & Reels Blocker
 *
 * Hides the newsfeed, stories tray, and reels, and redirects dedicated
 * reel / story pages back to the clean home page.
 *
 * Hiding is done by injecting a single CSS rule (display:none !important) for
 * every matching selector. A stylesheet matches new nodes as Facebook's SPA
 * renders them, so no MutationObserver is needed to keep the feed hidden. This
 * is also why stories were reliably removed while the feed was not: stories
 * still match an aria-label, but Facebook recently removed `role="feed"` and
 * `data-pagelet` from the home feed.
 *
 * Current (2026) home-feed posts are numbered with the ARIA attribute
 * `aria-posinset`, so that is now the primary feed selector. The role /
 * data-pagelet selectors are kept as fallbacks for group feeds and search.
 */
(function () {
  "use strict";

  // Page paths that are almost exclusively reels / stories and should be
  // redirected away entirely.
  const REDIRECT_PATHS = ["/reel/", "/reels/", "/stories/", "/reels_tab/"];

  const SELECTORS = [
    // --- Newsfeed ---
    "[aria-posinset]",            // current home-feed post container
    'div[data-pagelet^="FeedUnit"]',
    'div[data-pagelet="MainFeed"]',
    'div[data-pagelet="Feed"]',
    'div[role="feed"]',           // legacy / group feeds

    // --- Stories & reels ---
    'div[aria-label="Stories"]',
    'div[aria-label="Reels"]',
    'div[role="region"][aria-label*="Stories"]',
    'div[role="region"][aria-label*="Reels"]',
    'div[data-pagelet="Stories"]',
    'div[data-pagelet="RootStoriesFeedUnit"]',
    'div[data-pagelet="StoriesFeedUnit"]',
    'div[data-pagelet="ReelsRootPagelet"]',
    'div[data-pagelet="VideoChannelHomeUnit"]',

    // --- Links / cards to reels / watch / stories ---
    'a[href*="/reel/"]',
    'a[href*="/reels/"]',
    'a[href*="/stories/"]',
    'a[href*="/watch/"]',
  ];

  const SHOW_NOTE = true;
  const NOTE_TEXT = "Your feed, stories, and reels are hidden. Enjoy the quiet.";
  const NOTE_STYLE =
    "display:block;margin:32px auto;padding:20px 24px;max-width:480px;" +
    "text-align:center;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
    "font-size:15px;color:#65676b;background:#ffffff;border:1px solid #e4e6eb;border-radius:8px;";

  let enabled = true;
  let styleEl = null;
  let noteEl = null;

  function buildCss() {
    return SELECTORS.map(function (s) {
      return s + "{display:none !important;}";
    }).join("\n");
  }

  function setBlocking(on) {
    if (on && !styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "feed-blocker-style";
      styleEl.textContent = buildCss();
      (document.head || document.documentElement).appendChild(styleEl);
    } else if (!on && styleEl) {
      styleEl.remove();
      styleEl = null;
    }
  }

  function ensureNote() {
    if (!SHOW_NOTE || !enabled || !document.body) return;
    if (noteEl && document.body.contains(noteEl)) return;
    noteEl = document.createElement("div");
    noteEl.id = "feed-blocker-note";
    noteEl.textContent = NOTE_TEXT;
    noteEl.setAttribute("style", NOTE_STYLE);
    document.body.appendChild(noteEl);
  }

  function removeNote() {
    if (noteEl) {
      noteEl.remove();
      noteEl = null;
    }
  }

  function redirectIfNeeded() {
    if (!enabled) return;
    const path = location.pathname.toLowerCase();
    const redirect = REDIRECT_PATHS.some(function (p) {
      return path.startsWith(p);
    });
    if (redirect && location.href.toLowerCase().indexOf("/messages/") === -1) {
      location.replace("https://www.facebook.com/");
    }
  }

  function apply(on) {
    enabled = on;
    setBlocking(on);
    if (on) {
      ensureNote();
      redirectIfNeeded();
    } else {
      removeNote();
    }
  }

  // Re-run the cheap checks as Facebook re-renders / navigates.
  const observer = new MutationObserver(function () {
    if (!enabled) return;
    ensureNote();
    redirectIfNeeded();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  function loadFromStorage() {
    try {
      chrome.storage.local.get({ enabled: true }, function (res) {
        apply(!!res.enabled);
      });
    } catch (e) {
      apply(true);
    }
  }

  try {
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area === "local" && changes.enabled) {
        apply(!!changes.enabled.newValue);
      }
    });
  } catch (e) {
    /* ignore */
  }

  // Hide immediately (default enabled); storage read then reconciles the toggle.
  setBlocking(true);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadFromStorage);
  } else {
    loadFromStorage();
  }
})();
