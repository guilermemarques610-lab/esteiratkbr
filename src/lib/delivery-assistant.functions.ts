import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({
  orderId: z.string().max(80),
  token: z.string().max(80),
  context: z.string().min(1).max(3000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1200) })).min(1).max(12),
});

export const askDeliveryAssistant = createServerFn({ method: "POST" })
  .inputValidator(input => schema.parse(input))
  .handler(async ({ data }) => {
    if (data.orderId === "exemplo-0000") {
      return { answer: null, error: "O assistente fica disponível no link privado do seu pedido." };
    }
    {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { trackingAccessMatches } = await import("./order-tracking");
      const { emailTrackingAccessMatches } = await import("./email-tracking-access.server");
      const { data: order } = await supabaseAdmin.from("pix_orders").select("id,tracking_access_hash").eq("id", data.orderId).maybeSingle();
      const ok = !!order && (await trackingAccessMatches(data.token, order.tracking_access_hash) ||
        await emailTrackingAccessMatches(data.token, order.id, order.tracking_access_hash, process.env["LOVABLE_API_KEY"]));
      if (!ok) return { answer: null, error: "Abra o link privado do seu pedido para usar o assistente." };
    }
    try {
      const { answerDeliveryQuestion } = await import("./delivery-assistant.server");
      const answer = await answerDeliveryQuestion(data.context, data.history.slice(-8));
      return answer ? { answer, error: null } : { answer: null, error: "Não consegui responder agora. Tente de novo em instantes." };
    } catch (e) {
      console.error("delivery assistant failed", (e as Error)?.message);
      return { answer: null, error: "Assistente indisponível no momento. Tente de novo em instantes." };
    }
  });
