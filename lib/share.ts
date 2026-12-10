// Android/Chrome "Share to FwdMD" (Web Share Target): the OS opens /?text=...&title=...&url=... . Prefill only; the
// person still taps Check. Pure function so `node --test` can cover it.
export function sharedText(search: string): string {
  const q = new URLSearchParams(search);
  const parts = ["text", "title", "url"].map((k) => (q.get(k) ?? "").trim()).filter(Boolean);
  return [...new Set(parts)].join("\n").slice(0, 6000);
}
