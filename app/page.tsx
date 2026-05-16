"use client"

import { useSession, signIn, signOut } from "next-auth/react"
import { useEffect, useState } from "react"
import { EmailThread } from "@/lib/adapters/gmail"

type EnrichedEmail = EmailThread & {
  summary?: string
  priority?: "High" | "Medium" | "Low"
  enriching?: boolean
  expanded?: boolean
}

type View = "inbox" | "compose" | "reply"

const priorityColor = { High: "#ef4444", Medium: "#f59e0b", Low: "#9ca3af" }
const priorityLabel = { High: "🔴 High", Medium: "🟡 Medium", Low: "⚪ Low" }

export default function InboxPage() {
  const { data: session, status } = useSession()
  const [emails, setEmails] = useState<EnrichedEmail[]>([])
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState<View>("inbox")
  const [selectedEmail, setSelectedEmail] = useState<EnrichedEmail | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [searching, setSearching] = useState(false)

  // Compose state
  const [composeTo, setComposeTo] = useState("")
  const [composeSubject, setComposeSubject] = useState("")
  const [composeBody, setComposeBody] = useState("")
  const [draftLoading, setDraftLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendSuccess, setSendSuccess] = useState(false)

  useEffect(() => {
    if (!session) return
    loadEmails()
  }, [session])

  function loadEmails() {
    setLoading(true)
    fetch("/api/inbox")
      .then(r => r.json())
      .then(data => {
        const threads: EnrichedEmail[] = (data.threads || []).map((t: EmailThread) => ({
          ...t, enriching: true
        }))
        setEmails(threads)
        setLoading(false)
        threads.forEach((thread, index) => enrichEmail(thread, index))
      })
  }

  function enrichEmail(thread: EmailThread, index: number) {
    fetch("/api/enrich", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: thread.subject,
        from: thread.from,
        body: thread.preview || thread.subject
      })
    })
      .then(r => r.json())
      .then(enriched => {
        setEmails(prev => prev.map((e, i) =>
          i === index ? { ...e, summary: enriched.summary, priority: enriched.priority, enriching: false } : e
        ))
      })
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!searchQuery.trim()) { loadEmails(); return }
    setSearching(true)
    const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`)
    const data = await res.json()
    const threads: EnrichedEmail[] = (data.threads || []).map((t: EmailThread) => ({
      ...t, enriching: true
    }))
    setEmails(threads)
    setSearching(false)
    threads.forEach((thread, index) => enrichEmail(thread, index))
  }

  async function handleArchive(e: React.MouseEvent, threadId: string) {
    e.stopPropagation()
    await fetch("/api/modify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, action: "archive" })
    })
    setEmails(prev => prev.filter(em => em.id !== threadId))
  }

  async function handleDelete(e: React.MouseEvent, threadId: string) {
    e.stopPropagation()
    if (!confirm("Move this email to trash?")) return
    await fetch("/api/modify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ threadId, action: "delete" })
    })
    setEmails(prev => prev.filter(em => em.id !== threadId))
  }

  async function handleAIDraft() {
    if (!composeBody && !composeSubject) return
    setDraftLoading(true)
    const res = await fetch("/api/enrich", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: composeSubject,
        from: composeTo,
        body: composeBody || composeSubject
      })
    })
    setDraftLoading(false)
  }

  async function handleReplyDraft() {
    if (!selectedEmail) return
    setDraftLoading(true)
    const res = await fetch("/api/enrich", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: selectedEmail.subject,
        from: selectedEmail.from,
        body: selectedEmail.preview || selectedEmail.subject
      })
    })
    const data = await res.json()
    setComposeBody(data.summary || "")
    setDraftLoading(false)
  }

  async function handleSend() {
    setSending(true)
    const res = await fetch("/api/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: composeTo,
        subject: composeSubject,
        body: composeBody,
        threadId: view === "reply" ? selectedEmail?.id : undefined
      })
    })
    setSending(false)
    if (res.ok) {
      setSendSuccess(true)
      setTimeout(() => {
        setSendSuccess(false)
        setView("inbox")
        setComposeTo("")
        setComposeSubject("")
        setComposeBody("")
      }, 1500)
    }
  }

  function openReply(email: EnrichedEmail) {
    setSelectedEmail(email)
    setComposeTo(email.from)
    setComposeSubject(`Re: ${email.subject}`)
    setComposeBody("")
    setView("reply")
  }

  if (status === "loading") {
    return <p style={{ padding: 24, fontFamily: "sans-serif" }}>Loading...</p>
  }

  if (!session) {
    return (
      <main style={{ maxWidth: 400, margin: "80px auto", padding: 24, fontFamily: "sans-serif" }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>✉️ Aether Mail</h1>
        <p style={{ color: "#6b7280", marginBottom: 24 }}>AI-powered email. Sign in with Gmail to get started.</p>
        <button onClick={() => signIn("google")} style={{
          background: "#111", color: "#fff", border: "none",
          padding: "10px 24px", borderRadius: 8, cursor: "pointer", fontSize: 14
        }}>
          Sign in with Gmail
        </button>
      </main>
    )
  }

  // COMPOSE / REPLY VIEW
  if (view === "compose" || view === "reply") {
    return (
      <main style={{ maxWidth: 700, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, borderBottom: "1px solid #f3f4f6", paddingBottom: 16 }}>
          <button onClick={() => setView("inbox")} style={{
            background: "none", border: "1px solid #e5e7eb", padding: "6px 12px",
            borderRadius: 6, cursor: "pointer", fontSize: 13
          }}>
            ← Back
          </button>
          <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
            {view === "reply" ? `Reply to ${selectedEmail?.from.replace(/<.*>/, "").trim()}` : "New Email"}
          </h1>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 4 }}>To</label>
            <input
              value={composeTo}
              onChange={e => setComposeTo(e.target.value)}
              placeholder="recipient@email.com"
              style={{
                width: "100%", padding: "8px 12px", border: "1px solid #e5e7eb",
                borderRadius: 6, fontSize: 14, boxSizing: "border-box"
              }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, color: "#6b7280", display: "block", marginBottom: 4 }}>Subject</label>
            <input
              value={composeSubject}
              onChange={e => setComposeSubject(e.target.value)}
              placeholder="Subject"
              style={{
                width: "100%", padding: "8px 12px", border: "1px solid #e5e7eb",
                borderRadius: 6, fontSize: 14, boxSizing: "border-box"
              }}
            />
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <label style={{ fontSize: 12, color: "#6b7280" }}>Message</label>
              <button
                onClick={view === "reply" ? handleReplyDraft : handleAIDraft}
                disabled={draftLoading}
                style={{
                  fontSize: 12, color: "#7c3aed", background: "#f5f3ff",
                  border: "1px solid #ddd6fe", padding: "4px 10px",
                  borderRadius: 6, cursor: "pointer"
                }}
              >
                {draftLoading ? "⏳ Drafting..." : "✨ AI Draft"}
              </button>
            </div>
            <textarea
              value={composeBody}
              onChange={e => setComposeBody(e.target.value)}
              placeholder="Write your message here or click AI Draft..."
              rows={10}
              style={{
                width: "100%", padding: "8px 12px", border: "1px solid #e5e7eb",
                borderRadius: 6, fontSize: 14, boxSizing: "border-box",
                resize: "vertical", fontFamily: "sans-serif"
              }}
            />
          </div>

          <button
            onClick={handleSend}
            disabled={sending || !composeTo || !composeSubject || !composeBody}
            style={{
              background: sending ? "#9ca3af" : "#111", color: "#fff",
              border: "none", padding: "10px 24px", borderRadius: 8,
              cursor: sending ? "not-allowed" : "pointer", fontSize: 14,
              alignSelf: "flex-start"
            }}
          >
            {sending ? "Sending..." : sendSuccess ? "✅ Sent!" : "Send"}
          </button>
        </div>
      </main>
    )
  }

  // INBOX VIEW
  return (
    <main style={{ maxWidth: 700, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
      {/* Header */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        marginBottom: 16, borderBottom: "1px solid #f3f4f6", paddingBottom: 16
      }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>✉️ Aether Mail</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, color: "#6b7280" }}>{session.user?.email}</span>
          <button onClick={() => { setView("compose"); setComposeTo(""); setComposeSubject(""); setComposeBody("") }} style={{
            background: "#111", color: "#fff", border: "none",
            padding: "6px 14px", borderRadius: 6, cursor: "pointer", fontSize: 13
          }}>
            ✏️ Compose
          </button>
          <button onClick={() => signOut()} style={{
            fontSize: 12, color: "#6b7280", background: "none",
            border: "1px solid #e5e7eb", padding: "4px 10px",
            borderRadius: 6, cursor: "pointer"
          }}>
            Sign out
          </button>
        </div>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search emails..."
          style={{
            flex: 1, padding: "8px 12px", border: "1px solid #e5e7eb",
            borderRadius: 6, fontSize: 14
          }}
        />
        <button type="submit" style={{
          background: "#f3f4f6", border: "1px solid #e5e7eb",
          padding: "8px 16px", borderRadius: 6, cursor: "pointer", fontSize: 13
        }}>
          {searching ? "..." : "Search"}
        </button>
        {searchQuery && (
          <button type="button" onClick={() => { setSearchQuery(""); loadEmails() }} style={{
            background: "none", border: "1px solid #e5e7eb",
            padding: "8px 12px", borderRadius: 6, cursor: "pointer", fontSize: 13
          }}>
            Clear
          </button>
        )}
      </form>

      {loading && <p style={{ color: "#6b7280", fontSize: 14 }}>Fetching your emails...</p>}

      {/* Email list */}
      {emails.map((email, index) => (
        <div
          key={email.id}
          style={{
            padding: "12px 0", borderBottom: "1px solid #f3f4f6", cursor: "pointer"
          }}
          onClick={() => setEmails(prev => prev.map((e, i) =>
            i === index ? { ...e, expanded: !e.expanded } : e
          ))}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            {/* Priority dot */}
            <div style={{
              width: 10, height: 10, borderRadius: "50%", marginTop: 5, flexShrink: 0,
              background: email.priority ? priorityColor[email.priority] : "#e5e7eb"
            }} />

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                <span style={{
                  fontSize: 13, fontWeight: email.unread ? 700 : 400,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                }}>
                  {email.from.replace(/<.*>/, "").trim()}
                </span>
                <span style={{ fontSize: 11, color: "#9ca3af", flexShrink: 0, marginLeft: 8 }}>
                  {email.enriching ? "⏳" : email.priority ? priorityLabel[email.priority] : ""}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: email.unread ? 600 : 400 }}>
                {email.subject}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: "#9ca3af" }}>
                {email.date}
              </p>
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button
                onClick={e => { e.stopPropagation(); openReply(email) }}
                style={{
                  fontSize: 11, padding: "3px 8px", borderRadius: 4,
                  border: "1px solid #e5e7eb", background: "#f9fafb",
                  cursor: "pointer", color: "#374151"
                }}
              >
                Reply
              </button>
              <button
                onClick={e => handleArchive(e, email.id)}
                style={{
                  fontSize: 11, padding: "3px 8px", borderRadius: 4,
                  border: "1px solid #e5e7eb", background: "#f9fafb",
                  cursor: "pointer", color: "#374151"
                }}
              >
                Archive
              </button>
              <button
                onClick={e => handleDelete(e, email.id)}
                style={{
                  fontSize: 11, padding: "3px 8px", borderRadius: 4,
                  border: "1px solid #fee2e2", background: "#fef2f2",
                  cursor: "pointer", color: "#ef4444"
                }}
              >
                Delete
              </button>
            </div>
          </div>

          {/* Expanded AI summary */}
          {email.expanded && (
            <div style={{
              marginTop: 12, marginLeft: 22, background: "#f9fafb",
              borderRadius: 8, padding: "12px 14px", fontSize: 13, color: "#374151"
            }}>
              {email.enriching ? (
                <p style={{ margin: 0, color: "#9ca3af" }}>⏳ AI is summarizing...</p>
              ) : email.summary ? (
                <>
                  <p style={{
                    margin: "0 0 8px", fontWeight: 600, fontSize: 11,
                    color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em"
                  }}>
                    AI Summary
                  </p>
                  {email.summary.split("\n").map((line, i) =>
                    line.trim() ? <p key={i} style={{ margin: "4px 0", lineHeight: 1.5 }}>{line}</p> : null
                  )}
                </>
              ) : (
                <p style={{ margin: 0, color: "#9ca3af" }}>No summary available</p>
              )}
            </div>
          )}
        </div>
      ))}
    </main>
  )
}