export const siteAssetBucket = "site-assets";
export const maxSiteAssetSize = 8 * 1024 * 1024;

export function isValidSiteAssetPath(path: unknown): path is string {
  return typeof path === "string" && path.length > 0 && path.length <= 500 && path.split("/").every((segment) => segment && segment !== "." && segment !== "..");
}

export function getSiteAssetPath(imageUrl: string): string | null {
  const projectUrl = process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL;
  if (!projectUrl) return null;
  try {
    const url = new URL(imageUrl);
    const project = new URL(projectUrl);
    const prefix = `/storage/v1/object/public/${siteAssetBucket}/`;
    if (url.protocol !== "https:" || url.hostname !== project.hostname || !url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    return isValidSiteAssetPath(path) ? path : null;
  } catch {
    return null;
  }
}

export function isAllowedSiteImageUrl(imageUrl: string, url?: URL): boolean {
  if (imageUrl.length > 2048) return false;
  let parsed = url;
  if (!parsed) {
    try {
      parsed = new URL(imageUrl);
    } catch {
      return false;
    }
  }
  return parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.port && (
    parsed.hostname === "images.unsplash.com" || getSiteAssetPath(imageUrl) !== null
  );
}
