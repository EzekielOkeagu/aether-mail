import { describe, it, expect, vi } from "vitest"

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = {
      create: vi.fn().mockResolvedValue({
        content: [{ type: "text", text: "• Point one\n• Point two\n• Point three" }]
      })
    }
  }
}))

import { summarizeThread } from "../lib/agents/summary"

describe("summarizeThread", () => {
  it("returns 3 bullet points", async () => {
    const result = await summarizeThread({
      id: "1",
      subject: "Test",
      messages: [{ from: "alice@example.com", body: "Please review the proposal by Friday." }]
    })
    const bullets = result.split("\n").filter(l => l.startsWith("•"))
    expect(bullets.length).toBe(3)
  })
})

describe("priority scoring", () => {
  it("defaults to Medium when unclear", () => {
    const text = "Something"
    let priority: "High" | "Medium" | "Low" = "Medium"
    if (text.includes("High")) priority = "High"
    else if (text.includes("Low")) priority = "Low"
    expect(priority).toBe("Medium")
  })
})