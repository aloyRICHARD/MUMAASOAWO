# Supabase setup

1. Create a project at supabase.com (free tier is fine to test; use a paid plan at launch, free projects pause when inactive).
2. **SQL Editor**: run `schema.sql`, then `seed.sql`.
3. **Project Settings > API**: copy the Project URL and the `anon` public key into `.env` (see `.env.example`). Never use the `service_role` key in the website.
4. Restart `npm run dev`. With the keys set, products and stock load from the database and checkout creates real orders. Without them, the site runs in local demo mode.
5. **Admin**: Authentication > Users > add a user, then in SQL Editor run
   `insert into admins values ('<that user id>');`
   View orders in the Table Editor; edit stock there.
6. **Before launch**: run `update app_settings set value='prod' where key='env';` This disables the simulated payment function.

## What is protected
- Customers can read products only. They cannot read, insert or change orders directly.
- Orders are created only through `create_order`, which recomputes every price, the coupon and delivery fee, and reserves stock in one transaction.
- Each order has a secret token; `get_order` and `cancel_order` need it.
- Real payment confirmation (`paid`) is not implemented. It needs a server function receiving a verified MTN/Airtel webhook.
