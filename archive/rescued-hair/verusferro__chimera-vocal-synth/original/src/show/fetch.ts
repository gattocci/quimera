/** ms with no new bytes before a download is given up and asked for again */
export const STALL_MS = 8000;

/**
 * A file, read whole (`.json()`, `.arrayBuffer()` on the result as on any response). A download that
 * stops arriving is cut after `stall` ms of nothing and asked for again, up to `tries` times:
 * Cloudflare's HTTP/3 sometimes stalls a big file it streams from the tunnel (a .tele, which its
 * edge doesn't cache), and the page said "Loading the song…" for ever. A failed status is not retried.
 */
export async function fetchOk(url: string, tries = 3, stall = STALL_MS): Promise<Response> {
  const ctl = new AbortController();
  let timer = setTimeout(() => ctl.abort(), stall);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(`${url}: ${r.status} ${r.statusText}`);
    const reader = r.body!.getReader();
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value as Uint8Array<ArrayBuffer>);
      clearTimeout(timer);
      timer = setTimeout(() => ctl.abort(), stall);
    }
    return new Response(new Blob(parts), { headers: r.headers });
  } catch (e) {
    if (ctl.signal.aborted && tries > 1) return fetchOk(url, tries - 1, stall);
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
