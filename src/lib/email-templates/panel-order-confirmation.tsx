import React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  subject?: string; title?: string; highlight?: string; body?: string; buttonText?: string;
  trackingUrl?: string; signature?: string; senderName?: string; accent?: string; altLinkText?: string; test?: boolean;
}
function Email({ subject, title, highlight, body, buttonText, trackingUrl, signature, senderName, accent = "#f26522", altLinkText, test }: Props) {
  return <Html lang="pt-BR"><Head /><Preview>{subject || "Confirmação do pedido"}</Preview>
    <Body style={{ backgroundColor: "#ffffff", margin: 0, padding: "24px 0", fontFamily: "Arial, sans-serif" }}>
      <Container style={{ maxWidth: "560px", margin: "0 auto", border: "1px solid #eeeeee", borderRadius: "8px", overflow: "hidden" }}>
        <Section style={{ padding: "24px", backgroundColor: accent }}><Text style={{ color: "#ffffff", margin: 0, fontWeight: 700, fontSize: "18px" }}>{senderName || "Lar Achadinhos"}</Text></Section>
        <Section style={{ padding: "28px 24px", color: "#292929" }}>
          {test && <Text style={{ color: "#555555", fontWeight: 700 }}>TESTE DE E-MAIL — não representa uma compra ou pagamento real.</Text>}
          <Heading style={{ fontSize: "26px", margin: "0 0 18px" }}>{title || "Pagamento confirmado!"}</Heading>
          {highlight && <Text style={{ fontWeight: 700, lineHeight: "24px" }}>{highlight}</Text>}
          {(body || "").split(/\n\s*\n/).map((paragraph, index) => <Text key={index} style={{ whiteSpace: "pre-line", fontSize: "15px", lineHeight: "24px" }}>{paragraph}</Text>)}
          {trackingUrl && <Section style={{ textAlign: "center", padding: "12px 0" }}><Button href={trackingUrl} style={{ backgroundColor: accent, color: "#ffffff", borderRadius: "8px", padding: "14px 24px", fontWeight: 700 }}>{buttonText || "Acompanhar meu pedido"}</Button></Section>}
          {altLinkText && <Text>{altLinkText}</Text>}
          {signature && <><Hr /><Text style={{ whiteSpace: "pre-line", color: "#666666", fontSize: "13px" }}>{signature}</Text></>}
        </Section>
      </Container>
    </Body>
  </Html>;
}
export const template = {
  component: Email,
  subject: data => String(data["subject"] || "Confirmação do pedido — Lar Achadinhos"),
  displayName: "Modelo do painel — confirmação de compra",
  previewData: { title: "Pagamento confirmado!", highlight: "Seu pedido está sendo preparado.", body: "Resumo da compra e link individual de acompanhamento.", senderName: "Lar Achadinhos" },
} satisfies TemplateEntry;