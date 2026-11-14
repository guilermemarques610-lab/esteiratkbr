CREATE TABLE public.payment_receipts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 order_id uuid NOT NULL UNIQUE REFERENCES public.pix_orders(id),
 storage_path text NOT NULL,
 mime_type text NOT NULL,
 size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 31457280),
 status text NOT NULL DEFAULT 'uploading' CHECK (status IN ('uploading','received')),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_receipts TO authenticated;
GRANT ALL ON public.payment_receipts TO service_role;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read payment receipts" ON public.payment_receipts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins read private receipt files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'payment-receipts' AND public.has_role(auth.uid(), 'admin'));