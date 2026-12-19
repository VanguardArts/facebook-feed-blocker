/*
 * Facebook Feed, Stories & Reels Blocker
 *
 * Hides the newsfeed, stories tray, and reels, and redirects dedicated
 * reels/stories pages back to your clean home page.
 *
 * Facebook changes its markup frequently, so we use two layers of defense:
 *   1. A MutationObserver that continuously scans the DOM for matching
 *      elements and hides them the moment they appear.
 *   2. URL checks that redirect dedicated reel / story pages.
 *
 * Everything is gated on an `enabled` flag stored in chrome.storage, so the
 * toolbar popup can turn the blocker on or off at any time.
 */

(function () {
  "use strict";

  const BLOCKED_ATTR = "data-feed-blocker";

  // Page paths that are almost exclusively reels / stories and should be
  // redirected away entirely.
  const REDIRECT_PATHS = ["/reel/", "/reels/", "/stories/", "/reels_tab/"];

  // Selectors matched against the live DOM. We keep these broad but specific
  // enough to avoid eating legitimate UI like messages or notifications.
  const SELECTORS = [
    // The main newsfeed column.
    'div[role="feed"]',

    // Stories tray and story/reel overlays & side units.
    'div[aria-label="Stories"]',
    'div[aria-label="Reels"]',
    'div[role="region"][aria-label*="Stories"]',
    'div[role="region"][aria-label*="Reels"]',
    'div[aria-label*="Reels"]',
    'div[data-pagelet="Stories"]',
    'div[data-pagelet="RootStoriesFeedUnit"]',
    'div[data-pagelet="StoriesFeedUnit"]',
    'div[data-pagelet="ReelsRootPagelet"]',

    // Inline reels / short-video units inside the feed.
    'div[data-pagelet="VideoChannelHomeUnit"]',
    'div[data-pagelet="VideoChatHomeUnit"]',

    // Navigation links and cards pointing at reels / watch / stories.
    'a[href*="/reel/"]',
    'a[href*="/reels/"]',
    'a[href*="/stories/"]',
    'a[href*="/watch/"]',
  ];

  // A small, calm note shown in the (now empty) feed area, so the page does
  // not feel broken. Set to false to disable it.
  const SHOW_NOTE = true;
  const NOTE_TEXT = "Your feed, stories, and reels are hidden. Enjoy the quiet.";

  let enabled = true;
  let observer = null;
  let noteEl = null;
  const blockedElements = new Set();
  const blockedPrevDisplay = new WeakMap();

  // ---------------------------------------------------------------------------
  // Hiding helpers
  // ---------------------------------------------------------------------------

  function hideElement(el) {
    if (blockedElements.has(el)) return;
    blockedPrevDisplay.set(el, el.style.display);
    blockedElements.add(el);
    el.setAttribute(BLOCKED_ATTR, "1");
    el.style.setProperty("display", "none", "important");
  }

  function hideMatches(root) {
    for (const sel of SELECTORS) {
      let nodes;
      try {
        nodes = root.querySelectorAll(sel);
      } catch (e) {
        continue; // invalid selector, skip
      }
      for (const el of nodes) {
        hideElement(el);
      }
    }
  }

  function restoreAll() {
    for (const el of blockedElements) {
      el.style.removeProperty("display");
      const prev = blockedPrevDisplay.get(el);
      if (prev) el.style.display = prev;
      el.removeAttribute(BLOCKED_ATTR);
    }
    blockedElements.clear();
  }

  // ---------------------------------------------------------------------------
  // Friendly note
  // ---------------------------------------------------------------------------

  function ensureNote() {
    if (!SHOW_NOTE || !enabled) return;
    if (noteEl && document.body.contains(noteEl)) return;
    noteEl = document.createElement("div");
    noteEl.id = "feed-blocker-note";
    noteEl.textContent = NOTE_TEXT;
    noteEl.setAttribute(
      "style",
      "display:block; margin:32px auto; padding:20px 24px; max-width:480px;" +
        " text-align:center; font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
        " font-size:15px; color:#65676b; background:#ffffff; border:1px solid #e4e6eb;" +
        " border-radius:8px;"
    );
    const mount = document.body || document.documentElement;
    if (mount) mount.appendChild(noteEl);
  }

  function removeNote() {
    if (noteEl) {
      noteEl.remove();
      noteEl = null;
    }
  }

  // ---------------------------------------------------------------------------
  // URL redirect for dedicated reel / story pages
  // ---------------------------------------------------------------------------

  function redirectIfNeeded() {
    if (!enabled) return;
    const href = location.href.toLowerCase();
    const path = location.pathname.toLowerCase();
    const shouldRedirect =
      REDIRECT_PATHS.some((p) => path.startsWith(p)) && !href.includes("/messages/");
    if (shouldRedirect) {
      // Replace without leaving a back-button trap back onto the reel.
      location.replace("https://www.facebook.com/");
    }
  }

  // ---------------------------------------------------------------------------
  // Observer lifecycle
  // ---------------------------------------------------------------------------

  function start() {
    if (observer) return;
    hideMatches(document.documentElement);
    ensureNote();
    redirectIfNeeded();
    observer = new MutationObserver(function (mutations) {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            hideMatches(node);
          }
        }
        // Re-check the changed parent in case an attribute turned a node into
        // a feed/container.
        if (m.type === "attributes" || m.type === "childList") {
          const t = m.target;
          if (t && t.nodeType === Node.ELEMENT_NODE) hideMatches(t);
        }
      }
      // Continuously re-assert against the whole document on a light throttle,
      // which catches lazy-loaded feed units that SPA routing inserts without
      // firing childList mutations on an observed subtree.
      hideMatches(document.documentElement);
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }

  function stop() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    restoreAll();
    removeNote();
  }

  function apply(enabledFlag) {
    enabled = enabledFlag;
    if (enabled) {
      start();
    } else {
      stop();
    }
  }

  // ---------------------------------------------------------------------------
  // Init & storage
  // ---------------------------------------------------------------------------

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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadFromStorage);
  } else {
    loadFromStorage();
  }
})();
