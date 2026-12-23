export type InstaPost = { id: string; image: string; link: string; caption: string };

/**
 * Latest posts from @hennaa_tique via the Instagram API (needs INSTAGRAM_ACCESS_TOKEN —
 * a long-lived token from a Meta app with instagram_basic). Cached for an hour.
 * Returns null when not configured so the homepage shows curated tiles instead.
 */
export async function getInstagramPosts(limit = 8): Promise<InstaPost[] | null> {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return null;
  try {
    const url = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink&limit=${limit}&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as { data: { id: string; caption?: string; media_type: string; media_url: string; thumbnail_url?: string; permalink: string }[] };
    return data.data.map((p) => ({
      id: p.id,
      image: p.media_type === "VIDEO" ? p.thumbnail_url ?? p.media_url : p.media_url,
      link: p.permalink,
      caption: (p.caption ?? "").slice(0, 120),
    }));
  } catch {
    return null;
  }
}
