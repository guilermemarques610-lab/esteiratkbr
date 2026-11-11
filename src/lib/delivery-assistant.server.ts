import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

const INSTRUCTIONS = `Você é o assistente de entrega da loja. Responda em português do Brasil, de forma curta (até 4 frases), educada e tranquilizadora.
Use apenas os dados do pedido fornecidos. Explique o status atual e o próximo passo. Nunca invente prazos, códigos ou endereços que não estejam nos dados.
Se perguntarem sobre reembolso ou cancelamento, diga que podem usar o botão "Pedir reembolso" nesta janela e que o estorno leva até 30 dias para cair na conta.
Se a dúvida não for sobre o pedido, diga gentilmente que só ajuda com a entrega.`;

export type ChatTurn = { role: "user" | "assistant"; content: string };

export async function answerDeliveryQuestion(context: string, history: ChatTurn[]) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Assistente indisponível no momento.");
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
  });
  const result = streamText({
    model: provider.responses("openai/gpt-6-astra"),
    system: `${INSTRUCTIONS}\n\nDados do pedido:\n${context}`,
    messages: history,
    maxRetries: 0,
    providerOptions: { openai: { forceReasoning: true, reasoningEffort: "low", store: false, include: ["reasoning.encrypted_content"] } },
  });
  return (await result.text).trim();
}
