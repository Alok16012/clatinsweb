const STORAGE_IMAGE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//;

/** Images the built-in optimizer may resize: our own files and admin uploads. */
export function canOptimize(src: string) {
  const [path, query] = src.split('?');
  if (/\.(svg|gif)$/i.test(path)) return false;
  return (src.startsWith('/') && !src.startsWith('//') && query === undefined) || STORAGE_IMAGE.test(src);
}

/** Article bodies are saved HTML, so their pictures are resized and lazy-loaded here. */
export function optimizeHtmlImages(html: string) {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    let out = tag.replace(/(\ssrc=)(["'])(.*?)\2/i, (m, attr, quote, raw) => {
      const src = raw.replace(/&amp;/g, '&').trim();
      return canOptimize(src) ? `${attr}${quote}/_next/image?url=${encodeURIComponent(src)}&amp;w=1080&amp;q=75${quote}` : m;
    });
    if (!/\sloading=/i.test(out)) out = out.replace(/^<img/i, '<img loading="lazy" decoding="async"');
    return out;
  });
}
