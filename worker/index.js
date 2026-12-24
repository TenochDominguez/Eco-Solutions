// Worker de ecosolutions.com.mx (eco-solutions-site).
// Sirve los mismos archivos del repo (portada, /pedir/, /eco-rentas/, /eco-media/,
// /servicios/, /demos/, llms.txt, etc.) como archivos estáticos de Cloudflare.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname === "www.ecosolutions.com.mx") {
      url.hostname = "ecosolutions.com.mx";
      return Response.redirect(url.toString(), 301);
    }
    const res = await env.ASSETS.fetch(req);
    if (res.status === 404 && (req.method === "GET" || req.method === "HEAD")) {
      return Response.redirect(url.origin + "/", 302);
    }
    // Safari (iPhone) pide el video por partes: respondemos con 206 si hace falta.
    const range = req.headers.get("range");
    if (range && res.status === 200 && url.pathname.endsWith(".mp4")) return partial(res, range);
    return res;
  },
};

async function partial(res, range) {
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return new Response(buf, { status: 200, headers });
  let start = m[1] === "" ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] !== "" && m[2] !== "" ? Number(m[2]) : size - 1;
  if (start < 0 || start >= size || end < start) {
    return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  end = Math.min(end, size - 1);
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
}
