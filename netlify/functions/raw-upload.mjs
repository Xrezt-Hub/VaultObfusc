import { getStore } from "@netlify/blobs";

export default async (req) => {
  if (req.method !== "POST") {
    return json({ error: "Method not allowed, use POST" }, 405);
  }

  let body;
  try {
    body = await req.json();
  } catch (e) {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const { filename, content, version, timestamp } = body || {};
  if (!filename || content === undefined) {
    return json({ error: "filename and content are required" }, 400);
  }
  // keep filenames flat/safe — no path traversal
  const safeName = String(filename).replace(/[\\/]/g, "_").replace(/^\.+/, "");

  const store = getStore("vault-raw");
  const historyKey = `__history__${safeName}`;

  let history = [];
  try {
    const existing = await store.get(historyKey, { type: "json" });
    if (Array.isArray(existing)) history = existing;
  } catch (e) {
    /* no history yet */
  }

  const finalVersion = version || (history.length ? history[0].version + 1 : 1);
  const finalTimestamp = timestamp || new Date().toISOString();

  await store.set(safeName, content, {
    metadata: { version: finalVersion, timestamp: finalTimestamp },
  });

  history.unshift({ version: finalVersion, timestamp: finalTimestamp });
  await store.setJSON(historyKey, history);

  const origin = new URL(req.url).origin;
  const rawUrl = `${origin}/raw/${encodeURIComponent(safeName)}`;

  return json({ url: rawUrl, version: finalVersion, timestamp: finalTimestamp });
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const config = { path: "/.netlify/functions/raw-upload" };
