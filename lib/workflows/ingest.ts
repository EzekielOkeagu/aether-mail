import { summarizeThread } from "../agents/summary"
import { scorePriority } from "../agents/priority"

export type RawEmail = {
  id: string
  subject: string
  from: string
  body: string
}

export async function ingestEmail(email: RawEmail) {
  const [summary, priority] = await Promise.all([
    summarizeThread({
      id: email.id,
      subject: email.subject,
      messages: [{ from: email.from, body: email.body }]
    }),
    scorePriority({
      subject: email.subject,
      from: email.from,
      body: email.body
    })
  ])

  return {
    ...email,
    summary,
    priority,
    processedAt: new Date().toISOString()
  }
}