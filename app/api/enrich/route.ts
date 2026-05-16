import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
})

export async function POST(req: NextRequest) {
  const { subject, from, body } = await req.json()

  try {
    const [summaryRes, priorityRes] = await Promise.all([
      client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 200,
        messages: [{
          role: "user",
          content: `Summarize this email in exactly 3 bullet points. Each bullet one sentence. Start each with "• ".

From: ${from}
Subject: ${subject}
Body: ${body || subject}`
        }]
      }),
      client.messages.create({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 10,
        messages: [{
          role: "user",
          content: `Rate this email urgency. Reply with ONLY one word: High, Medium, or Low.

From: ${from}
Subject: ${subject}
Preview: ${body || subject}`
        }]
      })
    ])

    const summary = summaryRes.content[0].type === "text" ? summaryRes.content[0].text : ""
    const priorityText = priorityRes.content[0].type === "text" ? priorityRes.content[0].text.trim() : "Medium"

    let priority: "High" | "Medium" | "Low" = "Medium"
    if (priorityText.includes("High")) priority = "High"
    else if (priorityText.includes("Low")) priority = "Low"

    console.log("✅ Enriched:", subject, "→", priority)
    return NextResponse.json({ summary, priority })

  } catch (error: any) {
    console.error("❌ Enrichment failed:", error?.message || error)
    return NextResponse.json({ summary: "", priority: "Medium" })
  }
}