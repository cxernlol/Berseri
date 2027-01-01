import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { safeEqualSecret } from "@/lib/secure-compare";
import { getSiteAssetPath, siteAssetBucket } from "@/lib/site-assets";
import { collectSiteImageUrls, defaultSiteContent, normalizeSiteContent } from "@/lib/site-content";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || !safeEqualSecret(request.headers.get("authorization"), `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = createSupabaseAdminClient();
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: staged, error: stagedError } = await db.from("site_asset_uploads")
      .select("path")
      .lt("created_at", cutoff)
      .limit(100);
    if (stagedError) throw stagedError;
    const { data: existing, error: contentError } = await db.from("site_content")
      .select("hero_slides, about_story_image, about_story_alt, about_gallery")
      .eq("id", "main")
      .maybeSingle();
    if (contentError) throw contentError;
    const content = existing
      ? normalizeSiteContent({
          heroSlides: existing.hero_slides,
          aboutStoryImage: existing.about_story_image,
          aboutStoryAlt: existing.about_story_alt,
          aboutGallery: existing.about_gallery,
        })
      : normalizeSiteContent(defaultSiteContent);
    const used = new Set(collectSiteImageUrls(content).map(getSiteAssetPath).filter((path): path is string => Boolean(path)));
    const expired = (staged ?? []).map((row) => row.path);
    const removable = expired.filter((path) => !used.has(path));
    if (removable.length) {
      const { error: storageError } = await db.storage.from(siteAssetBucket).remove(removable);
      if (storageError) throw storageError;
    }
    const handled = expired.filter((path) => used.has(path) || removable.includes(path));
    if (handled.length) {
      const { error: deleteError } = await db.from("site_asset_uploads").delete().in("path", handled);
      if (deleteError) throw deleteError;
    }
    return NextResponse.json({ ok: true, removed: removable.length, markedUsed: expired.length - removable.length });
  } catch (error) {
    console.error("Staged site asset cleanup failed", error);
    return NextResponse.json({ error: "Staged asset cleanup unavailable" }, { status: 503 });
  }
}
