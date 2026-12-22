import { NextRequest, NextResponse } from "next/server";
import type { PhotoResult } from "@/lib/schemas";

export const runtime = "nodejs";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours per Pixabay API rules
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry {
  expiresAt: number;
  payload: PhotoResult;
}

// In-memory 24-hour cache (complements Next.js fetch revalidate & CDN s-maxage)
const photoCache = new Map<string, CacheEntry>();

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of photoCache.entries()) {
    if (entry.expiresAt <= now) {
      photoCache.delete(key);
    }
  }
  while (photoCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = photoCache.keys().next().value;
    if (!oldestKey) break;
    photoCache.delete(oldestKey);
  }
}

function makeFallback(query: string): PhotoResult {
  return {
    url: null,
    alt: query,
    author: null,
    authorUrl: null,
    pixabayUrl: null,
    fallback: true,
  };
}

interface PixabayHit {
  webformatURL?: string;
  largeImageURL?: string;
  tags?: string;
  user?: string;
  user_id?: number;
  pageURL?: string;
}

export async function GET(req: NextRequest) {
  const rawQuery = req.nextUrl.searchParams.get("q") ?? "";
  const query = rawQuery.trim().replace(/\s+/g, " ").slice(0, 90);

  if (!query) {
    return NextResponse.json(makeFallback("Example idea"), {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  }

  const cacheKey = query.toLowerCase();
  const cached = photoCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.payload, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        "X-Photo-Cache": "HIT",
      },
    });
  }

  const apiKey = process.env.PIXABAY_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(makeFallback(query), {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300",
      },
    });
  }

  try {
    const url = new URL("https://pixabay.com/api/");
    url.searchParams.set("key", apiKey);
    url.searchParams.set("q", query);
    url.searchParams.set("image_type", "photo");
    url.searchParams.set("orientation", "horizontal");
    url.searchParams.set("safesearch", "true");
    url.searchParams.set("per_page", "3");

    const res = await fetch(url.toString(), {
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return NextResponse.json(makeFallback(query), {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=600",
        },
      });
    }

    const data = (await res.json()) as { hits?: PixabayHit[] };
    const hit = data.hits?.find((item) => item.webformatURL || item.largeImageURL);

    if (!hit) {
      const fallback = makeFallback(query);
      pruneCache();
      photoCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload: fallback,
      });
      return NextResponse.json(fallback, {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        },
      });
    }

    const authorName = hit.user || "Pixabay Contributor";
    const authorUrl =
      hit.user && hit.user_id
        ? `https://pixabay.com/users/${encodeURIComponent(hit.user)}-${hit.user_id}/`
        : "https://pixabay.com/";

    const payload: PhotoResult = {
      url: hit.webformatURL || hit.largeImageURL || null,
      alt: hit.tags ? `Example photo: ${hit.tags}` : `Example photo for ${query}`,
      author: authorName,
      authorUrl,
      pixabayUrl: hit.pageURL || "https://pixabay.com/",
      fallback: false,
    };

    pruneCache();
    photoCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
        "X-Photo-Cache": "MISS",
      },
    });
  } catch (error) {
    console.warn("[Pixabay] Photo lookup failed:", error);
    return NextResponse.json(makeFallback(query), {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=300",
      },
    });
  }
}
