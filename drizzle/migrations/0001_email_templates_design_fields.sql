ALTER TABLE public.email_templates
  ADD COLUMN IF NOT EXISTS product_id text,
  ADD COLUMN IF NOT EXISTS sender_name text NOT NULL DEFAULT 'Lar Achadinhos',
  ADD COLUMN IF NOT EXISTS sender_email text,
  ADD COLUMN IF NOT EXISTS reply_to text,
  ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS highlight text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS button_text text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS accent_color text NOT NULL DEFAULT '#f26522',
  ADD COLUMN IF NOT EXISTS button_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS alt_link_text text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS signature text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT false;