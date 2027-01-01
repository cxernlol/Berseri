import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { defaultSiteContent, normalizeSiteContent, type SiteContent } from "@/lib/site-content";

export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site-content");

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false } }
    );
    const { data, error } = await supabase
      .from("site_content")
      .select("hero_slides, about_story_image, about_story_alt, about_gallery")
      .eq("id", "main")
      .maybeSingle();
    if (error) {
      console.error("Supabase site content could not be loaded.", error.message);
      return normalizeSiteContent(defaultSiteContent);
    }
    if (!data) return normalizeSiteContent(defaultSiteContent);
    return normalizeSiteContent({
      heroSlides: data.hero_slides,
      aboutStoryImage: data.about_story_image,
      aboutStoryAlt: data.about_story_alt,
      aboutGallery: data.about_gallery,
    });
  } catch (error) {
    console.error("Supabase site content could not be loaded.", error);
    return normalizeSiteContent(defaultSiteContent);
  }
}
