export const productImageBucket = "product-images";
export const maxProductImageSize = 5 * 1024 * 1024;

export function canOptimizeProductImage(src: string) {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && (
      url.hostname === "images.unsplash.com" ||
      (url.hostname.split(".").length === 3 && url.hostname.endsWith(".supabase.co") && url.pathname.startsWith(`/storage/v1/object/public/${productImageBucket}/`))
    );
  } catch {
    return false;
  }
}

export function getProductImagePath(imageUrl: string): string | null {
  const projectUrl = process.env.NEXT_PUBLIC_SANDBOX_SUPABASE_URL;
  if (!projectUrl) return null;
  try {
    const url = new URL(imageUrl);
    const project = new URL(projectUrl);
    const prefix = `/storage/v1/object/public/${productImageBucket}/`;
    if (url.protocol !== "https:" || url.hostname !== project.hostname || !url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    return path && path.split("/").every((segment) => segment && segment !== "." && segment !== "..") ? path : null;
  } catch {
    return null;
  }
}

export function isAllowedProductImageUrl(imageUrl: string, url: URL) {
  return url.protocol === "https:" && !url.username && !url.password && Boolean(url.hostname) && (
    url.hostname === "images.unsplash.com" || getProductImagePath(imageUrl) !== null || url.hostname.includes(".")
  );
}
