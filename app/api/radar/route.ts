import { radarSnapshot } from "@/lib/radar";

export const dynamic = "force-dynamic";

// Noisy daily counts per pack myth and language (see lib/radar.ts). No text or user data is ever stored or returned.
export async function GET() {
  const rows = await radarSnapshot();
  if (!rows) return Response.json({ enabled: false, rows: [] }, { headers: { "cache-control": "public, max-age=600" } });
  return Response.json({ enabled: true, epsilon: 1, show_min: 10, rows }, { headers: { "cache-control": "public, max-age=600" } });
}
