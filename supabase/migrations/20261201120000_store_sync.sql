create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  categories text[] not null default '{}',
  price integer not null check (price >= 0),
  original_price integer check (original_price is null or original_price >= price),
  rating numeric(2, 1) not null default 5 check (rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  label text,
  image_url text not null,
  description text not null default '',
  flower_meaning text,
  package_contents text[] not null default '{}',
  customization_options text[] not null default '{}',
  reviews jsonb not null default '[]'::jsonb check (jsonb_typeof(reviews) = 'array'),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  stock_tracked boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  phone text not null,
  phone_normalized text not null unique,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation', 'confirmed', 'preparing', 'completed', 'cancelled')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded')),
  payment_method text not null
    check (payment_method in ('transfer_bank', 'qris', 'cod', 'kartu_kredit')),
  subtotal integer not null check (subtotal >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  delivery_address text,
  delivery_city text,
  delivery_postal_code text,
  delivery_date date,
  delivery_time text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  product_slug text not null,
  product_image_url text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total >= 0),
  customizations jsonb not null default '{}'::jsonb,
  note text,
  stock_reserved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_customer_id_idx on public.orders (customer_id);
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

create or replace view public.customer_order_counts as
  select customer_id, count(*)::integer as order_count
  from public.orders
  where customer_id is not null
  group by customer_id;

alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "public can read active products" on public.products;
create policy "public can read active products"
  on public.products for select to anon, authenticated using (is_active);

drop policy if exists "users can read their own orders" on public.orders;
create policy "users can read their own orders"
  on public.orders for select to authenticated using (auth.uid() = user_id);

drop policy if exists "users can read their own order items" on public.order_items;
create policy "users can read their own order items"
  on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders
    where orders.id = order_items.order_id and orders.user_id = auth.uid()
  ));

revoke all on public.products, public.customers, public.orders, public.order_items from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.orders, public.order_items to authenticated;
grant all on public.products, public.customers, public.orders, public.order_items to service_role;
revoke all on public.customer_order_counts from public, anon, authenticated;
grant select on public.customer_order_counts to service_role;

-- The service-role-only server endpoint validates input and calls this transaction.
create or replace function public.create_store_order(
  p_user_id uuid,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_delivery_address text,
  p_delivery_city text,
  p_delivery_postal_code text,
  p_delivery_date date,
  p_delivery_time text,
  p_payment_method text,
  p_notes text,
  p_discount_code text,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_phone_normalized text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_subtotal integer := 0;
  v_discount_percentage integer := 0;
  v_discount_amount integer := 0;
  v_total integer;
begin
  if length(trim(coalesce(p_customer_name, ''))) not between 2 and 120 then
    raise exception 'Nama pelanggan tidak valid';
  end if;
  v_phone_normalized := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(v_phone_normalized) < 8 or length(v_phone_normalized) > 20 then
    raise exception 'Nomor WhatsApp tidak valid';
  end if;
  if p_email is not null and length(trim(p_email)) > 254 then
    raise exception 'Email terlalu panjang';
  end if;
  if p_payment_method not in ('transfer_bank', 'qris', 'cod', 'kartu_kredit') then
    raise exception 'Metode pembayaran tidak valid';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Daftar produk tidak valid';
  end if;
  if p_discount_code is not null then
    v_discount_percentage := case upper(trim(p_discount_code))
      when 'KEMBANG10' then 10
      when 'WISUDA20' then 20
      when 'NEWUSER' then 15
      else null
    end;
    if v_discount_percentage is null then
      raise exception 'Kode diskon tidak valid';
    end if;
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if coalesce(v_item->>'quantity', '') !~ '^[1-9][0-9]{0,2}$' then
      raise exception 'Jumlah produk tidak valid';
    end if;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity > 99 then raise exception 'Jumlah produk melebihi batas'; end if;
    select * into v_product
      from public.products
      where id = v_item->>'product_id' and is_active
      for share;
    if not found then raise exception 'Produk tidak ditemukan atau sudah nonaktif'; end if;
    if v_product.stock_tracked and v_product.stock_quantity < v_quantity then
      raise exception 'Stok produk % tidak mencukupi', v_product.name;
    end if;
    v_subtotal := v_subtotal + (v_product.price * v_quantity);
  end loop;

  v_discount_amount := round(v_subtotal * v_discount_percentage / 100.0)::integer;
  v_total := greatest(0, v_subtotal - v_discount_amount);

  insert into public.customers (auth_user_id, full_name, phone, phone_normalized, email)
  values (p_user_id, trim(p_customer_name), trim(p_phone), v_phone_normalized, nullif(trim(coalesce(p_email, '')), ''))
  on conflict (phone_normalized) do update set
    full_name = excluded.full_name,
    phone = excluded.phone,
    email = coalesce(excluded.email, customers.email),
    auth_user_id = coalesce(excluded.auth_user_id, customers.auth_user_id),
    updated_at = now()
  returning id into v_customer_id;

  v_order_id := gen_random_uuid();
  v_order_number := 'KB-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.orders (
    id, order_number, customer_id, user_id, payment_method, subtotal, discount_amount, total_amount,
    delivery_address, delivery_city, delivery_postal_code, delivery_date, delivery_time, notes
  ) values (
    v_order_id, v_order_number, v_customer_id, p_user_id, p_payment_method, v_subtotal, v_discount_amount, v_total,
    nullif(trim(coalesce(p_delivery_address, '')), ''), nullif(trim(coalesce(p_delivery_city, '')), ''),
    nullif(trim(coalesce(p_delivery_postal_code, '')), ''), p_delivery_date,
    nullif(trim(coalesce(p_delivery_time, '')), ''), nullif(trim(coalesce(p_notes, '')), '')
  );

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    select * into v_product from public.products where id = v_item->>'product_id' and is_active;
    insert into public.order_items (
      order_id, product_id, product_name, product_slug, product_image_url,
      unit_price, quantity, line_total, customizations, note
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.slug, v_product.image_url,
      v_product.price, v_quantity, v_product.price * v_quantity,
      case when jsonb_typeof(v_item->'customizations') = 'object' then v_item->'customizations' else '{}'::jsonb end,
      nullif(trim(coalesce(v_item->>'note', '')), '')
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_amount', v_discount_amount,
    'total_amount', v_total,
    'status', 'pending_confirmation',
    'payment_status', 'unpaid'
  );
end;
$$;

revoke all on function public.create_store_order(uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_store_order(uuid, text, text, text, text, text, text, date, text, text, text, text, jsonb) to service_role;

create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_product public.products%rowtype;
begin
  if p_status not in ('pending_confirmation', 'confirmed', 'preparing', 'completed', 'cancelled') then
    raise exception 'Status pesanan tidak valid';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan'; end if;
  if v_order.status = p_status then return; end if;
  if v_order.status in ('completed', 'cancelled') then raise exception 'Pesanan sudah berakhir'; end if;
  if (v_order.status = 'pending_confirmation' and p_status not in ('confirmed', 'cancelled'))
    or (v_order.status = 'confirmed' and p_status not in ('preparing', 'cancelled'))
    or (v_order.status = 'preparing' and p_status not in ('completed', 'cancelled')) then
    raise exception 'Perubahan status pesanan tidak valid';
  end if;

  if p_status = 'confirmed' then
    for v_item in select * from public.order_items where order_id = p_order_id order by id for update
    loop
      if v_item.product_id is null then raise exception 'Produk pesanan tidak tersedia'; end if;
      select * into v_product from public.products where id = v_item.product_id for update;
      if v_product.stock_tracked then
        update public.products
          set stock_quantity = stock_quantity - v_item.quantity, updated_at = now()
          where id = v_product.id and stock_quantity >= v_item.quantity;
        if not found then raise exception 'Stok % tidak mencukupi', v_product.name; end if;
        update public.order_items set stock_reserved = true where id = v_item.id;
      end if;
    end loop;
  elsif p_status = 'cancelled' then
    for v_item in select * from public.order_items where order_id = p_order_id and stock_reserved order by id for update
    loop
      update public.products set stock_quantity = stock_quantity + v_item.quantity, updated_at = now()
        where id = v_item.product_id;
      update public.order_items set stock_reserved = false where id = v_item.id;
    end loop;
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_update_order_status(uuid, text) to service_role;

-- Initial catalog is generated from data/products.ts. Products begin with stock tracking off because verified counts are not available yet.
insert into public.products (id, slug, name, categories, price, original_price, rating, review_count, label, image_url, description, flower_meaning, package_contents, customization_options, reviews, stock_quantity, stock_tracked, is_active) select id, slug, nama, kategori, harga, "hargaAsli", rating, "jumlahUlasan", label, gambar, deskripsi, "maknaBunga", coalesce("isiPaket", array[]::text[]), coalesce("pilihanKustomisasi", array[]::text[]), coalesce(ulasan, '[]'::jsonb), 0, false, true from jsonb_to_recordset($seed$[{"id":"prod-1","slug":"bouquet-mawar-rossa-romantis","nama":"Bouquet Mawar Rossa Romantis","kategori":["Anniversary","Ulang Tahun"],"harga":185000,"hargaAsli":220000,"rating":4.9,"jumlahUlasan":127,"label":"Terlaris DISKON","gambar":"https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=800&q=80","deskripsi":"Rangkaian mawar merah segar yang penuh makna cinta dan ketulusan. Cocok untuk mengungkapkan perasaan terdalam kepada orang yang kamu sayang.","maknaBunga":"Mawar merah telah lama menjadi simbol cinta yang abadi. Setiap kelopaknya menyimpan janji kesetiaan dan kehangatan yang tak lekang oleh waktu.","isiPaket":["12 tangkai mawar merah segar pilihan","Dibungkus kertas kraft premium warna nude","Pita satin merah mewah","Kartu ucapan custom gratis"],"pilihanKustomisasi":["Jumlah bunga (6, 12, 24, 50 tangkai)","Warna pita (Merah, Emas, Pink, Putih)","Pesan di kartu ucapan","Tambah cokelat premium Ferrero Rocher"],"ulasan":[{"id":"rev-1","name":"Aisyah","rating":5,"date":"2 hari lalu","comment":"Bunganya cantik sekali! Segar dan packagingnya rapi. Pasti pesan lagi!"},{"id":"rev-2","name":"Budi","rating":5,"date":"1 minggu lalu","comment":"Pengiriman tepat waktu, kondisi bunga masih sangat segar. Recommended!"},{"id":"rev-3","name":"Citra","rating":4.8,"date":"2 minggu lalu","comment":"Buketnya indah sesuai foto. Harga terjangkau untuk kualitas yang sebagus ini."}]},{"id":"prod-2","slug":"handbouquet-wisuda-pink-dreamy","nama":"Handbouquet Wisuda Pink Dreamy","kategori":["Wisuda"],"harga":225000,"rating":4.8,"jumlahUlasan":203,"label":"Best Seller Wisuda","gambar":"https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=800&q=80","deskripsi":"Kombinasi buket kelulusan bernuansa pink lembut yang anggun. Dilengkapi bunga baby's breath segar dan aksen pita pastel manis.","maknaBunga":"Warna pink lembut melambangkan kekaguman, kelembutan, dan apresiasi tulus atas perjuangan dan prestasi kelulusan yang membanggakan.","isiPaket":["10 tangkai mawar pink pastel & baby's breath","Kertas wrapping premium korean style water-resistant","Pita satin baby pink","Topper boneka toga wisuda mini + kartu ucapan"],"pilihanKustomisasi":["Warna tema wrapping (Soft Pink, Lilac, Sage Green)","Pilihan kartu ucapan ucapan selamat gelar","Bordir nama wisudawan di selempang pita"],"ulasan":[{"id":"rev-4","name":"Aisyah R.","rating":5,"date":"2 hari lalu","comment":"Buketnya cantik banget! Pas banget buat wisuda aku. Bunganya segar dan packagingnya rapi. Teman-teman pada nanya beli di mana 😍"},{"id":"rev-5","name":"Dinda S.","rating":4.8,"date":"3 hari lalu","comment":"Wrapping rapi banget ala Korea. Bunga tahan seharian selama prosesi wisuda."}]},{"id":"prod-3","slug":"buket-tulip-pastel-dreamy","nama":"Buket Tulip Pastel Dreamy","kategori":["Ulang Tahun","Anniversary"],"harga":165000,"rating":4.7,"jumlahUlasan":89,"gambar":"https://images.unsplash.com/photo-1582794543139-8ac9cb0f7b11?auto=format&fit=crop&w=800&q=80","deskripsi":"Keindahan bunga tulip pastel yang elegan dan menenangkan. Cocok sebagai hadiah ulang tahun atau ungkapan kasih sayang yang manis.","maknaBunga":"Tulip pastel adalah lambang kasih sayang murni, rasa hormat, dan doa tulus untuk awal yang baru dan penuh harapan.","isiPaket":["7 tangkai tulip pastel segar kualitas import","Kertas cellophane matte elegan","Pita organza lembut","Kartu ucapan kaligrafi cetak"],"pilihanKustomisasi":["Pilihan warna tulip (Pink, Kuning Pastel, Putih)","Pesan khusus di amplop lilin segel"],"ulasan":[{"id":"rev-6","name":"Fadhil","rating":5,"date":"5 hari lalu","comment":"Pacar saya suka sekali tulip pastelnya! Masih kuncup segar saat sampai."}]},{"id":"prod-4","slug":"bouquet-sunflower-ceria","nama":"Bouquet Sunflower Ceria","kategori":["Ucapan","Ulang Tahun"],"harga":145000,"rating":4.6,"jumlahUlasan":56,"gambar":"https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=800&q=80","deskripsi":"Bunga matahari mekar cerah yang memancarkan energi positif, kebahagiaan, dan kehangatan untuk hari istimewa sahabat atau keluarga.","maknaBunga":"Bunga matahari melambangkan keceriaan, loyalitas tanpa syarat, dan semangat untuk selalu menatap masa depan yang terang benderang.","isiPaket":["3 kuntum sunflower mekar besar + daun eucalyptus segar","Wrapping kertas cokelat kraft natural","Tali rami aesthetic + pita kuning cerah","Kartu ucapan custom"],"pilihanKustomisasi":["Pesan motivasi atau doa di kartu","Tambah balon foil mini ucapan"],"ulasan":[{"id":"rev-7","name":"Gita","rating":4.7,"date":"1 minggu lalu","comment":"Warnanya bener-bener cerah dan bikin yang nerima langsung senyum lebar!"}]},{"id":"prod-5","slug":"handbouquet-wisuda-classic-white","nama":"Handbouquet Wisuda Classic White","kategori":["Wisuda","Pernikahan"],"harga":195000,"rating":4.8,"jumlahUlasan":142,"label":"Pilihan Elegan","gambar":"https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=800&q=80","deskripsi":"Rangkaian mawar putih murni dan dedaunan eucalyptus pilihan yang memberikan nuansa klasik, bersih, dan berkelas tinggi.","maknaBunga":"Mawar putih melambangkan ketulusan hati, kesucian niat, dan penghormatan terdalam dalam momen bersejarah.","isiPaket":["10 tangkai mawar putih holland segar","Daun eucalyptus cinerea wangi","Wrapping putih mutiara semi-transparan","Pita sutra putih gading + kartu ucapan"],"pilihanKustomisasi":["Warna pita (Putih, Silver, Emas lembut)","Kartu ucapan kaligrafi"],"ulasan":[{"id":"rev-8","name":"Hendra","rating":5,"date":"2 minggu lalu","comment":"Sangat cocok untuk foto wisuda dan resepsi. Tampak mewah dan tahan lama."}]},{"id":"prod-6","slug":"buket-mawar-putih-duka","nama":"Buket Mawar Putih Duka","kategori":["Bela Sungkawa","Pernikahan"],"harga":175000,"rating":4.7,"jumlahUlasan":34,"gambar":"https://images.unsplash.com/photo-1525310072745-f49212b5ac6d?auto=format&fit=crop&w=800&q=80","deskripsi":"Rangkaian bunga putih tenang untuk menyampaikan ungkapan belasungkawa, simpati yang tulus, dan doa penghiburan bagi keluarga yang berduka.","maknaBunga":"Bunga putih dalam momen duka cita adalah lambang doa ketenangan jiwa, kepedulian mendalam, dan kedamaian abadi.","isiPaket":["Rangkaian mawar putih, krisan putih, dan daun pakis","Wrapping monokrom tenang dengan pita hitam/putih","Kartu ucapan simpati bertulisan belasungkawa resmi"],"pilihanKustomisasi":["Pita belasungkawa cetak nama pengirim","Pesan penghiburan khusus di kartu duka"],"ulasan":[{"id":"rev-9","name":"Keluarga Gunawan","rating":5,"date":"3 minggu lalu","comment":"Pengiriman sangat cepat dan tepat waktu ke rumah duka. Karangannya rapi dan sopan."}]},{"id":"prod-7","slug":"bouquet-mix-pastel-romantis","nama":"Bouquet Mix Pastel Romantis","kategori":["Ulang Tahun","Anniversary"],"harga":155000,"rating":4.7,"jumlahUlasan":78,"gambar":"https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=800&q=80","deskripsi":"Paduan manis aneka bunga bernuansa pastel lembut yang menyegarkan pandangan dan membangkitkan suasana hati bahagia.","maknaBunga":"Perpaduan warna pastel mencerminkan keharmonisan hubungan, keramahan, dan kelembutan kasih yang tulus tanpa pamrih.","isiPaket":["Kombinasi mawar pastel, carnation lembut, dan gomphrena","Wrapping kertas lilac & pink pastel kombinasi","Pita satin pastel ganda + kartu ucapan"],"pilihanKustomisasi":["Warna dominan buket (Pink / Ungu Lilac / Peach)","Kartu ucapan custom"],"ulasan":[{"id":"rev-10","name":"Larasati","rating":4.8,"date":"4 hari lalu","comment":"Warnanya gemas banget! Wangi bunganya juga alami dan tidak layu."}]},{"id":"prod-8","slug":"handbouquet-premium-rose-gold","nama":"Handbouquet Premium Rose Gold","kategori":["Anniversary","Pernikahan"],"harga":285000,"hargaAsli":320000,"rating":4.9,"jumlahUlasan":61,"label":"Premium DISKON","gambar":"https://images.unsplash.com/photo-1518895949257-7621c3c786d7?auto=format&fit=crop&w=800&q=80","deskripsi":"Buket eksklusif berukuran besar dengan paduan mawar premium impor, sentuhan emas mewah, dan kemasan eksklusif berkilau.","maknaBunga":"Kombinasi mawar impor dan rose gold melambangkan cinta yang berharga, penghormatan tinggi, dan kemegahan momen spesial.","isiPaket":["18 tangkai mawar premium pilihan dengan kelopak tebal","Wrapping metalik rose gold eksklusif","Pita beludru burgundy dengan aksen gold","Kotak kartu ucapan embossed mewah"],"pilihanKustomisasi":["Pilihan 18 hingga 36 tangkai","Tambah lampu LED fairy lights terpasang di buket","Pesan khusus berlapis laminasi emas"],"ulasan":[{"id":"rev-11","name":"Rian P.","rating":5,"date":"1 minggu lalu","comment":"Buket paling mewah yang pernah saya pesan. Istri saya sangat terharu saat anniversary ke-5."}]}]$seed$::jsonb) as p(id text, slug text, nama text, kategori text[], harga integer, "hargaAsli" integer, rating numeric, "jumlahUlasan" integer, label text, gambar text, deskripsi text, "maknaBunga" text, "isiPaket" text[], "pilihanKustomisasi" text[], ulasan jsonb) on conflict (id) do nothing;
