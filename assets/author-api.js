window.AUTHOR_API_URL = "https://script.google.com/macros/s/AKfycbwGp0Ud2MfnScdT5FiQhDKMgrXTlnnQ0Dq1oRnr0zNCOHDijNbkHoD_9rVMqHq-9jfFZA/exec";

const AuthorAPI = {
  cacheKey: "aviral_author_hub_cache_v1",
  cacheTTL: 1000 * 60 * 15, // 15 minutes

  async fetchAll(force = false) {
    if (!force) {
      try {
        const raw = localStorage.getItem(this.cacheKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Date.now() - parsed.ts < this.cacheTTL && parsed.data) {
            return parsed.data;
          }
        }
      } catch (_) {}
    }

    const res = await fetch(`${window.AUTHOR_API_URL}?action=all`, { cache: "no-store" });
    const data = await res.json();
    if (!data || !data.ok) {
      throw new Error(data?.error || "Failed to load master sheet data");
    }

    try {
      localStorage.setItem(this.cacheKey, JSON.stringify({ ts: Date.now(), data }));
    } catch (_) {}

    return data;
  },

  async subscribe(email, name = "Reader") {
    const payload = JSON.stringify({ action: "subscribe", email: email.trim(), name: name.trim() || "Reader" });
    try {
      const res = await fetch(window.AUTHOR_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: payload
      });
      const text = await res.text();
      return JSON.parse(text);
    } catch (_) {
      // Apps Script redirects on POST can trigger opaque CORS responses in browsers;
      // no-cors ensures the request still reaches doPost() reliably.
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
