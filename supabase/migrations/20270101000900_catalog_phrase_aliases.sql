create or replace function public.normalize_catalog_search(value text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  result text := lower(coalesce(value, ''));
  alias record;
begin
  result := replace(result, 'bouquet mawar rossa romantis', 'romantis merah mawar buket');
  result := replace(result, 'romantic red rose bouquet', 'romantis merah mawar buket');
  result := replace(result, 'buket tulip pastel dreamy', 'impian pastel tulip buket');
  result := replace(result, 'dreamy pastel tulip bouquet', 'impian pastel tulip buket');
  result := replace(result, 'bouquet sunflower ceria', 'ceria bunga matahari buket');
  result := replace(result, 'cheerful sunflower bouquet', 'ceria bunga matahari buket');
  result := replace(result, 'buket mawar putih duka', 'putih mawar duka buket');
  result := replace(result, 'white rose sympathy bouquet', 'putih mawar duka buket');
  result := replace(result, 'bouquet mix pastel romantis', 'romantis campuran pastel buket');
  result := replace(result, 'romantic pastel mix bouquet', 'romantis campuran pastel buket');
  for alias in
    select * from (values
      ('bouquet', 'buket'), ('flower', 'bunga'), ('flowers', 'bunga'),
      ('rose', 'mawar'), ('roses', 'mawar'), ('rossa', 'mawar'),
      ('sunflower', 'bunga matahari'), ('romantic', 'romantis'),
      ('cheerful', 'ceria'), ('dreamy', 'impian'), ('white', 'putih'),
      ('red', 'merah'), ('mix', 'campuran')
    ) as aliases(source, target)
  loop
    result := regexp_replace(result, '\m' || alias.source || '\M', alias.target, 'g');
  end loop;
  return btrim(regexp_replace(result, '[^a-z0-9]+', ' ', 'g'));
end;
$$;

revoke all on function public.normalize_catalog_search(text) from public, anon, authenticated;
grant execute on function public.normalize_catalog_search(text) to anon, authenticated;
