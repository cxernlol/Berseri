import { AdminDataError } from "@/components/admin/AdminDataError";
import { SiteContentEditor } from "@/components/admin/SiteContentEditor";
import { loadAdminSiteContent } from "@/app/admin/data";

export default async function AdminContentPage() {
  let content;
  let failed = false;
  try {
    content = await loadAdminSiteContent();
  } catch {
    failed = true;
  }
  if (failed || !content) return <AdminDataError section="konten" />;
  return <SiteContentEditor content={content} />;
}
