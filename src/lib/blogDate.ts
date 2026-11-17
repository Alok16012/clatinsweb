import type { Blog } from '@/data/blogs';

const MONTH_MAP: Record<string, number> = {
  jan:0, feb:1, mar:2, apr:3, may:4, jun:5,
  jul:6, aug:7, sep:8, sept:8, oct:9, nov:10, dec:11,
  january:0, february:1, march:2, april:3, june:5,
  july:6, august:7, september:8, october:9, november:10, december:11,
};

export function parseBlogDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const s = dateStr.trim();

  // "DD Mon YYYY" or "DD Mon, YYYY"  →  "05 Jun 2026", "15 May, 2026"
  const ddMonYYYY = s.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (ddMonYYYY) {
    const mo = MONTH_MAP[ddMonYYYY[2].toLowerCase()];
    if (mo !== undefined) return new Date(+ddMonYYYY[3], mo, +ddMonYYYY[1]);
  }

  // "Mon DD, YYYY"  →  "May 10, 2026", "April 28, 2026"
  const monDDYYYY = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monDDYYYY) {
    const mo = MONTH_MAP[monDDYYYY[1].toLowerCase()];
    if (mo !== undefined) return new Date(+monDDYYYY[3], mo, +monDDYYYY[2]);
  }

  // "DD/MM/YYYY" or "DD-MM-YYYY" (Indian format)
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) return new Date(+dmy[3], +dmy[2] - 1, +dmy[1]);

  // ISO / anything else
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/** Newest first; undated posts keep their relative order at the bottom. */
export function sortBlogsNewestFirst<T extends Pick<Blog, 'date'>>(blogs: T[]): T[] {
  return blogs
    .map((b, i) => ({ b, i, t: parseBlogDate(b.date)?.getTime() ?? null }))
    .sort((x, y) => {
      if (x.t === null && y.t === null) return x.i - y.i;
      if (x.t === null) return 1;
      if (y.t === null) return -1;
      return y.t - x.t || x.i - y.i;
    })
    .map((x) => x.b);
}
