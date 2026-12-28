import { getStore } from "@netlify/blobs";

export default async (req) => {
  const url = new URL(req.url);
  const file = url.searchParams.get("file");
  if (!file) return new Response("Missing file parameter", { status: 400 });

  const safeName = String(file).replace(/[\\/]/g, "_").replace(/^\.+/, "");
  const store = getStore("vault-raw");
  const content = await store.get(safeName);

  if (content === null) return new Response("Not found", { status: 404 });

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
};

export const config = { path: "/.netlify/functions/raw-view" };
