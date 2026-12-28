-- Optional illustrative products. Replace sample prices and stock before launch.
insert into devi_store.products (id, name, metal, audience, style, price_paise, stock, image_url, new_arrival, description)
values
 ('S001', 'Silver Payal (sample)', 'Silver', 'Women', 'Payal', 249900, 10, '/images/silver-payal.webp', true, 'Sample jewellery illustration.'),
 ('G001', 'Gold Ring (sample)', 'Gold', 'Women', 'Ring', 1599900, 5, '/images/solstice-ring.webp', true, 'Sample jewellery illustration.'),
 ('S002', 'Silver Earrings (sample)', 'Silver', 'Women', 'Earrings', 189900, 8, '/images/luna-hoops.webp', false, 'Sample jewellery illustration.'),
 ('G002', 'Gold Toe Ring (sample)', 'Gold', 'Women', 'Toe ring', 349900, 6, '/images/gold-toe-ring.webp', false, 'Sample jewellery illustration.')
on conflict (id) do nothing;
