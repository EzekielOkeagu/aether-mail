export type EmailThread = {
  id: string
  subject: string
  from: string
  preview: string
  date: string
  unread: boolean
  priority?: "High" | "Medium" | "Low"
  summary?: string
}

export async function fetchGmailThreads(accessToken: string): Promise<EmailThread[]> {
  const listRes = await fetch(
    "https://gmail.googleapis.com/gmail/v1/users/me/threads?maxResults=20&labelIds=INBOX",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  )
  const listData = await listRes.json()
  if (!listData.threads) return []

  const threads = await Promise.all(
    listData.threads.map(async (t: { id: string }) => {
      const res = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/threads/${t.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
      const data = await res.json()
      const msg = data.messages?.[0]
      const headers = msg?.payload?.headers || []
      const get = (name: string) =>
        headers.find((h: { name: string; value: string }) => h.name === name)?.value || ""

      return {
        id: t.id,
        subject: get("Subject") || "(no subject)",
        from: get("From"),
        preview: "",
        date: get("Date"),
        unread: msg?.labelIds?.includes("UNREAD") || false,
      }
    })
  )
  return threads
}