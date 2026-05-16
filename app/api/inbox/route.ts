import { getServerSession } from "next-auth"
import { authOptions } from "../auth/[...nextauth]/route"
import { fetchGmailThreads } from "@/lib/adapters/gmail"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await getServerSession(authOptions)

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Not authenticated", session }, { status: 401 })
  }

  const threads = await fetchGmailThreads(session.accessToken as string)
  return NextResponse.json({ threads })
}