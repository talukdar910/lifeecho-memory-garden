import { useEffect } from "react";

// Reloads open tabs once a newer published version is live (asset hashes in the HTML change).
function scriptSignature(html: string) {
  return Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g), (m) => m[1]).sort().join("|");
}

export function UpdateWatcher() {
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const current = Array.from(document.querySelectorAll<HTMLScriptElement>("script[src]"), (s) => s.getAttribute("src") ?? "").sort().join("|");
    if (!current) return;
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/?v=${Date.now()}`, { cache: "no-store", credentials: "same-origin" });
        if (!res.ok) return;
        const next = scriptSignature(await res.text());
        if (next && next !== current) { stopped = true; window.location.reload(); }
      } catch { /* offline: try again later */ }
    };
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, []);
  return null;
}
