import React from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  customerName?: string
  orderId?: string
  items?: string
  total?: string
  trackingUrl?: string
}

const Email = ({ customerName, orderId, items, total, trackingUrl }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Pagamento confirmado. Seu pedido na Lar Achadinhos já está em preparação.</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Lar Achadinhos</Text>
        <Heading style={heading}>Pagamento confirmado!</Heading>
        <Text style={paragraph}>Olá{customerName ? `, ${customerName}` : ''}! Recebemos o pagamento do seu pedido e agora ele já está em preparação.</Text>
        <Section style={summary}>
          <Text style={summaryTitle}>Resumo do pedido</Text>
          <Text style={summaryLine}><strong>Pedido:</strong> {orderId || 'Não informado'}</Text>
          <Text style={summaryLine}><strong>Itens:</strong> {items || 'Consulte os detalhes no acompanhamento do pedido.'}</Text>
          <Text style={summaryLine}><strong>Total pago:</strong> {total || 'Valor confirmado no pedido'}</Text>
        </Section>
        <Text style={paragraph}>Assim que houver uma movimentação real da entrega, ela aparecerá na página de acompanhamento.</Text>
        {trackingUrl ? (
          <Section style={buttonSection}>
            <Button href={trackingUrl} style={button}>Acompanhar meu pedido</Button>
          </Section>
        ) : null}
        <Hr style={divider} />
        <Text style={footer}>Atendimento Lar Achadinhos</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data) => `Pagamento confirmado${data['orderId'] ? ` — pedido ${data['orderId']}` : ''}`,
  displayName: 'Confirmação de pagamento',
  previewData: {
    customerName: 'Maria',
    orderId: 'A1B2C3D4',
    items: 'Esteira elétrica x1',
    total: 'R$ 105,40',
    trackingUrl: 'https://esteiratkbr.lovable.app/rastreio',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', margin: '0', padding: '24px 0' }
const container = { backgroundColor: '#ffffff', border: '1px solid #f1e7df', borderRadius: '12px', margin: '0 auto', maxWidth: '560px', padding: '28px 24px' }
const brand = { color: '#f26522', fontSize: '18px', fontWeight: '700', margin: '0 0 24px' }
const heading = { color: '#292524', fontSize: '26px', lineHeight: '32px', margin: '0 0 16px' }
const paragraph = { color: '#44403c', fontSize: '15px', lineHeight: '24px', margin: '0 0 18px' }
const summary = { backgroundColor: '#fff7ed', borderRadius: '10px', padding: '16px 18px', margin: '0 0 20px' }
const summaryTitle = { color: '#9a3412', fontSize: '14px', fontWeight: '700', margin: '0 0 10px' }
const summaryLine = { color: '#44403c', fontSize: '14px', lineHeight: '22px', margin: '0 0 6px' }
const buttonSection = { padding: '4px 0 12px', textAlign: 'center' as const }
const button = { backgroundColor: '#f26522', borderRadius: '8px', color: '#ffffff', display: 'inline-block', fontSize: '15px', fontWeight: '700', padding: '14px 24px', textDecoration: 'none' }
const divider = { borderColor: '#f1e7df', margin: '20px 0 16px' }
const footer = { color: '#78716c', fontSize: '13px', lineHeight: '20px', margin: '0' }
