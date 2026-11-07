import { createEmailWebhookHandler } from '@lovable.dev/email-js'
import { createFileRoute } from '@tanstack/react-router'

type Outcome = { status?: 'voltou' | 'reclamou'; error: string }

/** Mirrors delivery outcomes into the admin email history only; suppression itself is enforced by Lovable. */
async function markRecipient(recipient: string, outcome: Outcome) {
  if (!recipient) return
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const query = supabaseAdmin.from('order_email_sends')
    .update(outcome.status ? { status: outcome.status, error: outcome.error } : { error: outcome.error })
    .ilike('recipient', recipient.replace(/[\\%_]/g, (c) => `\\${c}`))
  const { error } = await (outcome.status ? query.in('status', ['enviado', 'enviando']) : query.eq('status', 'enviado'))
  if (error) throw new Error('Não foi possível atualizar o histórico de e-mails.')
}

export const Route = createFileRoute("/lovable/email/events")({
  server: {
    handlers: {
      POST: ({ request }) => {
        const apiKey = process.env['LOVABLE_API_KEY']
        if (!apiKey) {
          console.error('Missing required environment variables')
          return Response.json({ error: 'Server configuration error' }, { status: 500 })
        }
        const handler = createEmailWebhookHandler({
          apiKey,
          on: {
            // Updates are idempotent, so redeliveries are harmless.
            'email.bounced': async (event) => {
              await markRecipient(event.data.recipient, { status: 'voltou', error: 'O e-mail voltou: o endereço não existe ou recusou a mensagem.' })
            },
            'email.complaint': async (event) => {
              await markRecipient(event.data.recipient, { status: 'reclamou', error: 'A pessoa marcou o e-mail como spam.' })
            },
            'email.unsubscribed': async (event) => {
              await markRecipient(event.data.recipient, { error: 'A pessoa pediu para não receber mais e-mails.' })
            },
          },
        })
        return handler(request)
      },
    },
  },
})
