import Anthropic from "@anthropic-ai/sdk"

const client = new Anthropic()

export type EmailThread = {
  id: string
  subject: string
  messages: { from: string; body: string }[]
}

export async function summarizeThread(thread: EmailThread): Promise<string> {
  const fullText = thread.messages
    .map(m => `From: ${m.from}\n${m.body}`)
    .join("\n---\n")

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 200,
    messages: [{
      role: "user",
      content: `Summarize this email thread in exactly 3 short bullet points.
Each bullet should be one sentence. Start each with "• ".
Focus on: what needs to happen, who needs to do it, and any deadline.

Thread:
${fullText}`
    }]
  })

  return response.content[0].type === "text" ? response.content[0].text : ""
}