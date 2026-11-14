import { createServerFn } from "@tanstack/react-start";
import { receiptSchema, receiptAccessSchema, receiptSignatureMatches } from "./payment-receipt";
import { trackingAccessMatches } from "./order-tracking";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const preparePaymentReceipt = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => receiptSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("pix_orders").select("tracking_access_hash,pix_qrcode").eq("id", data.orderId).maybeSingle();
    if (error || !order?.pix_qrcode || !await trackingAccessMatches(data.token, order.tracking_access_hash)) throw new Error("Não foi possível acessar este pedido.");
    const { data: previous, error: readError } = await supabaseAdmin.from("payment_receipts").select("status,storage_path,mime_type,size_bytes").eq("order_id", data.orderId).maybeSingle();
    if (readError) throw new Error("Não foi possível preparar o envio.");
    if (previous?.status === "received") return { received: true, url: null };
    if (previous && (previous.mime_type !== data.mime || previous.size_bytes !== data.size)) throw new Error("Selecione o mesmo arquivo para tentar novamente.");
    const path = previous?.storage_path ?? `${data.orderId}/${crypto.randomUUID()}`;
    if (!previous) {
      const { error: insertError } = await supabaseAdmin.from("payment_receipts").insert({ order_id: data.orderId, storage_path: path, mime_type: data.mime, size_bytes: data.size });
      if (insertError) throw new Error("Não foi possível preparar o envio. Tente novamente.");
    }
    const { data: signed, error: signedError } = await supabaseAdmin.storage.from("payment-receipts").createSignedUploadUrl(path);
    if (signedError || !signed) throw new Error("Não foi possível preparar o envio.");
    return { received: false, url: signed.signedUrl };
  });

export const finishPaymentReceipt = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => receiptAccessSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin.from("pix_orders").select("tracking_access_hash").eq("id", data.orderId).maybeSingle();
    if (!order || !await trackingAccessMatches(data.token, order.tracking_access_hash)) throw new Error("Não foi possível acessar este pedido.");
    const { data: receipt, error } = await supabaseAdmin.from("payment_receipts").select("storage_path,mime_type,size_bytes,status").eq("order_id", data.orderId).maybeSingle();
    if (error || !receipt) throw new Error("Comprovante não encontrado.");
    if (receipt.status === "received") return { received: true };
    const { data: file, error: downloadError } = await supabaseAdmin.storage.from("payment-receipts").download(receipt.storage_path);
    if (downloadError || !file) throw new Error("O arquivo não chegou. Tente enviar novamente.");
    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (file.size !== receipt.size_bytes || !receiptSignatureMatches(signature, receipt.mime_type)) {
      await supabaseAdmin.storage.from("payment-receipts").remove([receipt.storage_path]);
      throw new Error("Arquivo inválido. Envie um comprovante JPG, PNG, WEBP ou PDF válido.");
    }
    const { error: updateError } = await supabaseAdmin.from("payment_receipts").update({ status: "received" }).eq("order_id", data.orderId);
    if (updateError) throw new Error("Não foi possível concluir o envio. Tente novamente.");
    return { received: true };
  });

export const getPaymentReceiptLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !admin) throw new Error("Acesso restrito.");
    const { data: receipt, error } = await context.supabase.from("payment_receipts").select("storage_path").eq("order_id", data.orderId).eq("status", "received").maybeSingle();
    if (error) throw new Error("Não foi possível consultar o comprovante.");
    if (!receipt) return { url: null };
    const { data: signed, error: signedError } = await context.supabase.storage.from("payment-receipts").createSignedUrl(receipt.storage_path, 300);
    if (signedError) throw new Error("Não foi possível abrir o comprovante.");
    return { url: signed?.signedUrl ?? null };
  });