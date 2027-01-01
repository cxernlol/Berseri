create table if not exists public.site_content (
  id text primary key default 'main' check (id = 'main'),
  hero_slides jsonb not null check (jsonb_typeof(hero_slides) = 'array'),
  about_story_image text not null,
  about_story_alt text not null default '',
  about_gallery jsonb not null check (jsonb_typeof(about_gallery) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "public can read site content" on public.site_content;
create policy "public can read site content"
  on public.site_content for select to anon, authenticated using (true);

revoke all on public.site_content from public, anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant all on public.site_content to service_role;

insert into public.site_content (id, hero_slides, about_story_image, about_story_alt, about_gallery)
values (
  'main',
  $hero$[
    {
      "id": "slide-1",
      "subtitle": "RANGKAIAN BUNGA SEGAR & ABADI",
      "title": "Keindahan di Setiap Kelopak",
      "buttonText": "LIHAT KATALOG",
      "buttonLink": "#katalog",
      "image": "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1920&q=85",
      "alt": "Keindahan di Setiap Kelopak - Kembang Berseri"
    },
    {
      "id": "slide-2",
      "subtitle": "UNTUK MOMEN SPESIAL BERHARGA",
      "title": "Buket & Dekorasi Bunga Custom",
      "buttonText": "JELAJAHI KOLEKSI",
      "buttonLink": "/katalog",
      "image": "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1920&q=85",
      "alt": "Buket & Dekorasi Bunga Custom"
    },
    {
      "id": "slide-3",
      "subtitle": "PENGIRIMAN HARI YANG SAMA BANDUNG & SEKITARNYA",
      "title": "Ungkapkan Perasaan Terdalammu",
      "buttonText": "PESAN CUSTOM",
      "buttonLink": "/katalog",
      "image": "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=1920&q=85",
      "alt": "Ungkapkan Perasaan Terdalammu"
    }
  ]$hero$::jsonb,
  'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=1000&q=80',
  'Florist merangkai bunga',
  $gallery$[
    {"id": "gallery-1", "image": "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 1"},
    {"id": "gallery-2", "image": "https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 2"},
    {"id": "gallery-3", "image": "https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 3"},
    {"id": "gallery-4", "image": "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 4"},
    {"id": "gallery-5", "image": "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 5"},
    {"id": "gallery-6", "image": "https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=600&q=80", "alt": "Galeri Karya 6"}
  ]$gallery$::jsonb
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Store admins can read site assets" on storage.objects;
create policy "Store admins can read site assets" on storage.objects
for select to authenticated
using (bucket_id = 'site-assets' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can upload site assets" on storage.objects;
create policy "Store admins can upload site assets" on storage.objects
for insert to authenticated
with check (bucket_id = 'site-assets' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can update site assets" on storage.objects;
create policy "Store admins can update site assets" on storage.objects
for update to authenticated
using (bucket_id = 'site-assets' and (select public.is_current_user_store_admin()))
with check (bucket_id = 'site-assets' and (select public.is_current_user_store_admin()));

drop policy if exists "Store admins can delete site assets" on storage.objects;
create policy "Store admins can delete site assets" on storage.objects
for delete to authenticated
using (bucket_id = 'site-assets' and (select public.is_current_user_store_admin()));
