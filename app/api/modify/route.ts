import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const { threadId, action } = await req.json()

  let url = ""
  let body = {}

  if (action === "archive") {
    url = `https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}/modify`
    body = { removeLabelIds: ["INBOX"] }
  } else if (action === "delete") {
    url = `https://gmail.googleapis.com/gmail/v1/users/me/threads/${threadId}/trash`
    body = {}
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  })

  if (!res.ok) {
    const error = await res.json()
    return NextResponse.json({ error }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}