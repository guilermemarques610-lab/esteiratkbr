import React from "react";
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";

function Email({ orders = [] }: { orders?: { label: string; url: string }[] }) {
  return <Html lang="pt-BR"><Head /><Preview>Seus links privados de acompanhamento</Preview>
    <Body style={{ backgroundColor: "#ffffff", fontFamily: "Arial, sans-serif", padding: "24px 0" }}>
      <Container style={{ maxWidth: "560px", padding: "24px", color: "#292929" }}>
        <Heading>Acompanhe seu pedido</Heading>
        <Text>Você solicitou os links de acompanhamento das suas compras. Toque no pedido que deseja consultar.</Text>
        {orders.map(order => <Section key={order.label} style={{ marginBottom: "20px" }}>
          <Text>{order.label}</Text>
          <Button href={order.url} style={{ backgroundColor: "#f26522", color: "#ffffff", padding: "14px 22px", borderRadius: "6px", fontWeight: 700 }}>Acompanhar meu pedido</Button>
        </Section>)}
        <Text style={{ fontSize: "12px", color: "#666666" }}>Este link é privado. Não compartilhe. Se você não solicitou esta mensagem, pode ignorá-la.</Text>
      </Container>
    </Body>
  </Html>;
}
export const template = { component: Email, subject: "Seus links de acompanhamento", displayName: "Recuperar acompanhamento", previewData: { orders: [] } } satisfies TemplateEntry;