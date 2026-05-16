import Anthropic from "@anthropic-ai/sdk"

const client = new Anthropic()

export type EmailInput = {
  subject: string
  from: string
  body: string
}

export async function scorePriority(email: EmailInput): Promise<"High" | "Medium" | "Low"> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 10,
    messages: [{
      role: "user",
      content: `Rate this email urgency. Reply with ONLY one word: High, Medium, or Low.

Subject: ${email.subject}
From: ${email.from}
Preview: ${email.body.slice(0, 200)}`
    }]
  })

  const text = response.content[0].type === "text" ? response.content[0].text.trim() : "Medium"
  if (text.includes("High")) return "High"
  if (text.includes("Low")) return "Low"
  return "Medium"
}