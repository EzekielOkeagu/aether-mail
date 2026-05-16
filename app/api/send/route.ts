import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const { to, subject, body, threadId, messageId } = await req.json()

  const message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    `Content-Type: text/plain; charset=utf-8`,
    threadId ? `In-Reply-To: ${messageId}` : "",
    "",
    body
  ].filter(Boolean).join("\r\n")

  const encoded = Buffer.from(message).toString("base64url")

  const res = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        raw: encoded,
        ...(threadId ? { threadId } : {})
      })
    }
  )

  const data = await res.json()
  if (!res.ok) {
    return NextResponse.json({ error: data }, { status: 400 })
  }
  return NextResponse.json({ success: true, data })
}