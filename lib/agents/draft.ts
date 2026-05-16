import Anthropic from "@anthropic-ai/sdk"

const client = new Anthropic()

export async function generateDraft(from: string, body: string): Promise<string> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 300,
    messages: [{
      role: "user",
      content: `Write a short professional reply to this email.
Match the tone of the sender. Write only the reply body, no subject line.

Original email from ${from}:
${body}`
    }]
  })

  return response.content[0].type === "text" ? response.content[0].text : ""
}