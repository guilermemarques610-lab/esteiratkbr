import React from "react";
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

interface Props {
  subject?: string;
  title?: string;
  highlight?: string;
  body?: string;
  trackingCode?: string;
  buttonText?: string;
  trackingUrl?: string;
  signature?: string;
  senderName?: string;
  accent?: string;
  altLinkText?: string;
  test?: boolean;
  openPixelUrl?: string;
}

function Email({ subject, title, highlight, body, trackingCode, buttonText, trackingUrl, signature, accent = "#ef4444", altLinkText, test, openPixelUrl }: Props) {
  return (
    <Html lang="pt-BR" dir="ltr">
      <Head />
      <Preview>{subject || "Pedido postado"}</Preview>
      <Body style={main}>
        <Section style={outer}>
          <Container style={card}>
            {test ? <Text style={testNotice}>TESTE DE E-MAIL — não representa uma compra ou pagamento real.</Text> : null}
            <Heading style={heading}>{title || "Pedido postado"}</Heading>
            {highlight ? <Text style={highlightText}>{highlight}</Text> : null}
            {(body || "").split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
              <Text key={index} style={paragraphText}>{paragraph}</Text>
            ))}
            {trackingCode ? <Text style={trackingBadge}>{trackingCode}</Text> : null}
            {trackingUrl ? (
              <Section style={buttonSection}>
                <Button href={trackingUrl} style={{ ...button, backgroundColor: accent }}>{buttonText || "Rastrear Pedido"}</Button>
              </Section>
            ) : null}
            {altLinkText ? <Text style={alternative}>{altLinkText}</Text> : null}
            {signature ? (
              <>
                <Hr style={divider} />
                <Text style={signatureText}>{signature}</Text>
              </>
            ) : null}
          </Container>
        </Section>
        {openPixelUrl ? <Img src={openPixelUrl} width="1" height="1" alt="" style={{ display: "block", width: "1px", height: "1px", border: 0 }} /> : null}
      </Body>
    </Html>
  );
}

export const template = {
  component: Email,
  subject: data => String(data["subject"] || "Pedido postado"),
  displayName: "Modelo do painel — pedido postado",
  previewData: {
    subject: "Pedido postado",
    title: "Pedido postado",
    body: "Olá João Silva, Boa notícia! Seu pedido foi postado e já está a caminho.",
    trackingCode: "TRACK-AB12-CD34",
    buttonText: "Rastrear Pedido",
    trackingUrl: "https://esteiratkbr.lovable.app/rastreio",
    signature: "Obrigado pela sua compra!",
    accent: "#ef4444",
  },
} satisfies TemplateEntry;

const main = { backgroundColor: "#ffffff", margin: "0", padding: "0", fontFamily: "Arial, sans-serif" };
const outer = { backgroundColor: "#f4f4f5", padding: "24px 12px" };
const card = { backgroundColor: "#ffffff", borderRadius: "16px", boxShadow: "0 8px 24px rgba(24, 24, 27, 0.08)", maxWidth: "480px", padding: "36px 32px 24px" };
const testNotice = { color: "#52525b", fontSize: "12px", fontWeight: 700, lineHeight: "18px", margin: "0 0 20px" };
const heading = { color: "#18181b", fontSize: "22px", lineHeight: "28px", margin: "0 0 16px" };
const highlightText = { color: "#3f3f46", fontSize: "14px", fontWeight: 700, lineHeight: "22px", margin: "0 0 12px" };
const paragraphText = { color: "#52525b", fontSize: "14px", lineHeight: "22px", margin: "0 0 16px", whiteSpace: "pre-line" as const };
const trackingBadge = { backgroundColor: "#f4f4f5", borderRadius: "6px", color: "#71717a", display: "inline-block", fontSize: "10px", letterSpacing: "0.3px", lineHeight: "14px", margin: "0", padding: "5px 8px" };
const buttonSection = { padding: "28px 0 20px", textAlign: "center" as const };
const button = { borderRadius: "8px", color: "#ffffff", display: "inline-block", fontSize: "13px", fontWeight: 700, lineHeight: "18px", padding: "10px 20px", textDecoration: "none" };
const alternative = { color: "#71717a", fontSize: "12px", lineHeight: "18px", margin: "0 0 16px", textAlign: "center" as const };
const divider = { borderColor: "#e4e4e7", margin: "0 0 20px" };
const signatureText = { color: "#a1a1aa", fontSize: "11px", lineHeight: "16px", margin: "0", textAlign: "center" as const, whiteSpace: "pre-line" as const };
