import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const query = searchParams.get("q") || ""

  const res = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=20&q=${encodeURIComponent(query)}`,
    { headers: { Authorization: `Bearer ${session.accessToken}` } }
  )

  const data = await res.json()
  if (!data.threads) return NextResponse.json({ threads: [] })

  const threads = await Promise.all(
    data.threads.map(async (t: { id: string }) => {
      const res = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${session.accessToken as string}` } }
      )
      const d = await res.json()
      const msg = d.messages?.[0]
      const headers = msg?.payload?.headers || []
      const get = (name: string) =>
        headers.find((h: { name: string; value: string }) => h.name === name)?.value || ""
      return {
        id: t.id,
        subject: get("Subject") || "(no subject)",
        from: get("From"),
        preview: "",
        date: get("Date"),
        unread: msg?.labelIds?.includes("UNREAD") || false
      }
    })
  )

  return NextResponse.json({ threads })
}