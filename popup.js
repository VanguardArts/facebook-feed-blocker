(function () {
  "use strict";

  const toggle = document.getElementById("toggle");
  const status = document.getElementById("status");

  function render(enabled) {
    toggle.checked = enabled;
    status.textContent = enabled ? "Active" : "Paused";
  }

  chrome.storage.local.get({ enabled: true }, function (res) {
    render(!!res.enabled);
  });

  toggle.addEventListener("change", function () {
    chrome.storage.local.set({ enabled: toggle.checked });
    render(toggle.checked);
  });
})();
