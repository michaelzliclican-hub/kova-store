-- Seed Categories
insert into public.categories (name, slug, description) values
  ('Outerwear', 'outerwear', 'Structured coats, technical shells, and tailored overshirts.'),
  ('Essentials', 'essentials', 'Heavyweight organic cotton tees, knitwear, and everyday layers.'),
  ('Bottoms', 'bottoms', 'Relaxed pleated trousers and raw selvedge denim.'),
  ('Accessories', 'accessories', 'Full-grain leather goods, canvas totes, and merino beanies.')
on conflict (slug) do nothing;

-- Seed Sample Product + Variants
with cat as (select id from public.categories where slug = 'outerwear' limit 1),
prod as (
  insert into public.products (category_id, name, slug, description, details, base_price_cents, images, is_active, is_featured)
  select
    cat.id,
    'Double-Faced Merino Overcoat',
    'double-faced-merino-overcoat',
    'Cut in a relaxed architectural silhouette from 640gsm Italian double-faced merino wool.',
    '["100% Australian RWS-certified merino wool (640gsm)", "Unlined double-faced construction", "Dry clean only"]'::jsonb,
    38000,
    array[
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
      'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=900&q=85'
    ],
    true,
    true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_variants (product_id, sku, size, color_name, color_hex, price_cents, stock_quantity)
select prod.id, v.sku, v.size, v.color_name, v.color_hex, v.price_cents, v.stock_quantity
from prod,
(values
  ('KOVA-MC-CHA-S', 'S', 'Charcoal', '#2b2b2b', 38000, 6),
  ('KOVA-MC-CHA-M', 'M', 'Charcoal', '#2b2b2b', 38000, 9),
  ('KOVA-MC-CHA-L', 'L', 'Charcoal', '#2b2b2b', 38000, 4),
  ('KOVA-MC-OAT-M', 'M', 'Oatmeal', '#d6cbb9', 38000, 5)
) as v(sku, size, color_name, color_hex, price_cents, stock_quantity)
on conflict (sku) do nothing;
