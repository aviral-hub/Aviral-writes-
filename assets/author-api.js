window.AUTHOR_API_URL = "https://script.google.com/macros/s/AKfycbwGp0Ud2MfnScdT5FiQhDKMgrXTlnnQ0Dq1oRnr0zNCOHDijNbkHoD_9rVMqHq-9jfFZA/exec";

const AuthorAPI = {
  cacheKey: "aviral_author_hub_cache_v2",
  syncIntervalMs: 1000 * 120, // Auto-sync every 2 minutes for active users

  getCached() {
    try {
      const raw = localStorage.getItem(this.cacheKey);
      return raw ? JSON.parse(raw).data : null;
    } catch (_) {
      return null;
    }
  },

  async fetchAll(force = false) {
    // Bust browser/Apps Script caching with timestamp query param
    const url = `${window.AUTHOR_API_URL}?action=all&_t=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error(data?.error || "Failed to load master sheet data");
    }
    try {
      localStorage.setItem(this.cacheKey, JSON.stringify({ ts: Date.now(), data }));
    } catch (_) {}
    return data;
  },

  /**
   * Auto-syncs for every visitor:
   * 1. Immediately paints cached data (if any) so the UI feels instant.
   * 2. Always fetches fresh Sheet data in the background on load.
   * 3. Re-syncs whenever the user switches back to the tab and every 2 minutes.
   */
  startAutoSync(onUpdate, onError) {
    const cached = this.getCached();
    if (cached && typeof onUpdate === "function") {
      onUpdate(cached, { source: "cache" });
    }

    const syncNow = () => {
      this.fetchAll(true)
        .then(fresh => {
          if (typeof onUpdate === "function") onUpdate(fresh, { source: "live" });
        })
        .catch(err => {
          if (typeof onError === "function") onError(err);
        });
    };

    syncNow();
    const timer = setInterval(syncNow, this.syncIntervalMs);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncNow();
    });
    return () => clearInterval(timer);
  },

  async subscribe(email, name = "Reader") {
    const payload = JSON.stringify({
      action: "subscribe",
      email: email.trim(),
      name: name.trim() || "Reader"
    });
    try {
      const res = await fetch(window.AUTHOR_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: payload
      });
      const text = await res.text();
      return JSON.parse(text);
    } catch (_) {
      await fetch(window.AUTHOR_API_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: payload
      });
      return { ok: true, message: "Subscribed! Check your inbox for your welcome note." };
    }
  }
};

function initThemeToggle() {
  const html = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;
  if (localStorage.getItem("theme") === "light") {
    html.classList.remove("dark");
    toggle.textContent = "Dark Mode";
  }
  toggle.addEventListener("click", () => {
    html.classList.toggle("dark");
    const isDark = html.classList.contains("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    toggle.textContent = isDark ? "Paper Mode" : "Dark Mode";
  });
}
