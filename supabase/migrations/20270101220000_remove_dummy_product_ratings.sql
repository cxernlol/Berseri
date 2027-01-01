update public.products
set rating = 0,
    review_count = 0,
    reviews = '[]'::jsonb;
