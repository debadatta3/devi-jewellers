# Devi Jewellers - Supabase edition

This edition replaces the Dropbox CSV integration with Supabase Postgres and Supabase Storage. Netlify hosts the storefront and server functions. WhatsApp remains the customer communication channel.

## What happens

- The storefront reads active products from `devi_store.products`.
- Product photos can use object paths in the `jewellery-photos` Storage bucket. An image URL is also supported.
- Checkout records the customer's details and order lines in `devi_store.orders` and `devi_store.order_items`.
- The customer then opens the prefilled WhatsApp message and taps Send to contact Devi Jewellers.
- Orders start as `awaiting_whatsapp`. Recording a request does not prove the WhatsApp message was sent.
- Product prices are in INR. Stock is checked at checkout and maintained manually.

## Project setup

A project operator needs to apply the SQL file in `supabase/migrations/` to the intended Supabase project. The optional `supabase/seed.sql` contains clearly labelled sample products. Replace sample prices, photos and stock before launch.

The deployment needs a Supabase database connection string in the server environment variable `SUPABASE_DB_URL`. Use a connection method suited to serverless functions. The project URL goes in `SUPABASE_URL` for product photo URLs. Product photos require a publicly served `jewellery-photos` bucket. Keep connection details out of the website and do not share them in chat.

The database objects are in the `devi_store` schema. The project operator can maintain products and review orders through the Supabase project tools. There is no custom customer or admin login in this edition.

## Product fields

- `id`, `name`, `metal` (Gold or Silver), `audience` (Women, Men or Kids)
- `style` (Earrings, Payal, Ring, Toe ring or Necklaces)
- `price_paise` (₹2,499 is 249900), `stock`, `description`
- `image_path` (object path in jewellery-photos), or `image_url`
- `new_arrival` and `active`

## Build and deploy

```sh
npm ci
npm test
npm run build
```

Deploy the source project to Netlify with its functions included. The included `netlify.toml` defines the build and routing. Uploading a single HTML file cannot deploy the functions.

## Verification and limits

The included tests exercise the adapter against a simulated database. A live Supabase connection and migration have not been tested or applied in your project. No existing Dropbox data has been moved automatically.

This edition records order requests and opens WhatsApp. It does not collect online payment or automatically decrement stock. A live deployment needs operational monitoring and backups appropriate to the store.
