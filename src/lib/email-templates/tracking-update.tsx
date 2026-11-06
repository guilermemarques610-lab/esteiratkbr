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
  statusLabel?: string
  description?: string
  location?: string
  trackingCode?: string
  trackingUrl?: string
}

const Email = ({ customerName, orderId, statusLabel, description, location, trackingCode, trackingUrl }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>{statusLabel || 'Há uma nova atualização no rastreio do seu pedido.'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Lar Achadinhos</Text>
        <Heading style={heading}>Atualização do seu pedido</Heading>
        <Text style={paragraph}>Olá{customerName ? `, ${customerName}` : ''}! Seu pedido{orderId ? ` ${orderId}` : ''} teve uma nova movimentação.</Text>
        <Section style={updateBox}>
          <Text style={status}>{statusLabel || 'Pedido atualizado'}</Text>
          <Text style={descriptionText}>{description || 'Abra o acompanhamento para conferir os detalhes mais recentes.'}</Text>
          {location ? <Text style={detail}><strong>Local:</strong> {location}</Text> : null}
          {trackingCode ? <Text style={detail}><strong>Código de rastreio:</strong> {trackingCode}</Text> : null}
        </Section>
        {trackingUrl ? (
          <Section style={buttonSection}>
            <Button href={trackingUrl} style={button}>Ver acompanhamento</Button>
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
  subject: (data) => `${data['statusLabel'] || 'Atualização do rastreio'}${data['orderId'] ? ` — pedido ${data['orderId']}` : ''}`,
  displayName: 'Atualização de rastreio',
  previewData: {
    customerName: 'Maria',
    orderId: 'A1B2C3D4',
    statusLabel: 'Pedido enviado',
    description: 'Seu pacote foi entregue à transportadora.',
    location: 'São Paulo, SP',
    trackingCode: 'BR123456789BR',
    trackingUrl: 'https://esteiratkbr.lovable.app/rastreio',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', margin: '0', padding: '24px 0' }
const container = { backgroundColor: '#ffffff', border: '1px solid #f1e7df', borderRadius: '12px', margin: '0 auto', maxWidth: '560px', padding: '28px 24px' }
const brand = { color: '#f26522', fontSize: '18px', fontWeight: '700', margin: '0 0 24px' }
const heading = { color: '#292524', fontSize: '26px', lineHeight: '32px', margin: '0 0 16px' }
const paragraph = { color: '#44403c', fontSize: '15px', lineHeight: '24px', margin: '0 0 18px' }
const updateBox = { backgroundColor: '#fff7ed', borderLeft: '4px solid #f26522', borderRadius: '8px', padding: '16px 18px', margin: '0 0 20px' }
const status = { color: '#9a3412', fontSize: '17px', fontWeight: '700', margin: '0 0 8px' }
const descriptionText = { color: '#44403c', fontSize: '14px', lineHeight: '22px', margin: '0 0 8px' }
const detail = { color: '#57534e', fontSize: '13px', lineHeight: '21px', margin: '0' }
const buttonSection = { padding: '4px 0 12px', textAlign: 'center' as const }
const button = { backgroundColor: '#f26522', borderRadius: '8px', color: '#ffffff', display: 'inline-block', fontSize: '15px', fontWeight: '700', padding: '14px 24px', textDecoration: 'none' }
const divider = { borderColor: '#f1e7df', margin: '20px 0 16px' }
const footer = { color: '#78716c', fontSize: '13px', lineHeight: '20px', margin: '0' }
