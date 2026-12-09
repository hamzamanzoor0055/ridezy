import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { CircleAlert, MessageCircle, Send, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { describeError } from '@/lib/errors'
import { cx, formatDateTime, formatTime } from '@/lib/format'
import Avatar from '@/components/ui/Avatar'
import { Spinner } from '@/components/ui/States'

const MESSAGE_COLUMNS = 'id, booking_id, sender_id, content, created_at'

/** Logs the raw Supabase error (code, message, details, hint) and returns a UI string. */
function reportError(action, error, fallback) {
  console.error(`[ChatDrawer] ${action} failed:`, {
    code: error?.code,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  })
  const friendly = describeError(error, fallback)
  // describeError maps 42501 to a generic sentence; keep the real reason visible too.
  return error?.code === '42501' && error?.message ? `${friendly} (${error.message})` : friendly
}

function formatMessageTimestamp(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  return sameDay ? formatTime(date) : formatDateTime(date)
}

/**
 * Slide-over live chat drawer scoped to a single booking.
 *
 * Loads message history from `messages` ordered by `created_at ASC` and
 * subscribes to Supabase Realtime `INSERT` events for `booking_id=eq.${bookingId}`.
 */
export default function ChatDrawer({ bookingId, currentUserId, otherUserName, onClose }) {
  const titleId = useId()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)

  const bottomRef = useRef(null)
  const inputRef = useRef(null)
  const hasScrolledRef = useRef(false)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const displayName = otherUserName?.trim() || 'Ride chat'

  const loadMessages = useCallback(async () => {
    if (!bookingId) return
    setLoading(true)
    setLoadError(null)
    const { data, error } = await supabase
      .from('messages')
      .select(MESSAGE_COLUMNS)
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: true })

    if (error) {
      setLoadError(reportError('load messages', error, 'Could not load messages. Please try again.'))
      setLoading(false)
      return
    }
    setMessages(data ?? [])
    setLoading(false)
  }, [bookingId])

  // Initial fetch + Realtime subscription for new INSERTs on this booking.
  useEffect(() => {
    if (!bookingId) return undefined

    let active = true
    hasScrolledRef.current = false
    setMessages([])
    setSendError(null)
    setDraft('')

    const fetchInitial = async () => {
      setLoading(true)
      setLoadError(null)
      const { data, error } = await supabase
        .from('messages')
        .select(MESSAGE_COLUMNS)
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: true })

      if (!active) return
      if (error) {
        setLoadError(reportError('load messages', error, 'Could not load messages. Please try again.'))
      } else {
        setMessages(data ?? [])
      }
      setLoading(false)
    }

    fetchInitial()

    const channel = supabase
      .channel(`booking-chat-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          if (!active) return
          const incoming = payload.new
          if (!incoming) return
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]))
        },
      )
      .subscribe((status, err) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(`[ChatDrawer] realtime subscription ${status}:`, err?.message ?? err)
        }
      })

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [bookingId])

  // Lock page scroll and close on Escape while the drawer is open.
  useEffect(() => {
    if (!bookingId) return undefined

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 50)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [bookingId])

  // Auto-scroll to the newest message whenever the list updates.
  useEffect(() => {
    if (loading) return
    const behavior = hasScrolledRef.current ? 'smooth' : 'auto'
    bottomRef.current?.scrollIntoView({ behavior })
    hasScrolledRef.current = true
  }, [messages, loading])

  const handleSend = async (event) => {
    event?.preventDefault()
    const content = draft.trim()
    if (!content || sending || !bookingId || !currentUserId) return

    setSending(true)
    setSendError(null)

    const { data, error } = await supabase
      .from('messages')
      .insert({
        booking_id: bookingId,
        sender_id: currentUserId,
        content,
      })
      .select(MESSAGE_COLUMNS)
      .single()

    setSending(false)

    if (error) {
      setSendError(reportError('send message', error, 'Could not send message. Please try again.'))
      return
    }

    setDraft('')
    if (data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]))
    }
    inputRef.current?.focus()
  }

  const handleInputKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  if (!bookingId) return null

  return (
    <div className="fixed inset-0 z-[1200] flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-navy/60 backdrop-blur-sm animate-fade-in"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-pop animate-fade-in"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-line bg-surface px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={displayName} size={40} className="ring-line" />
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-base font-bold text-ink">
                {displayName}
              </h2>
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-faint">
                <span className="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
                Live ride chat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Messages list */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-page/60 px-4 py-4">
          {loading ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-ink-faint">
              <Spinner size={22} className="text-teal-text" />
              <p className="text-xs font-semibold">Loading conversation…</p>
            </div>
          ) : loadError ? (
            <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <p className="flex items-start gap-2 text-sm font-medium text-rose-700 dark:text-rose-400">
                <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                {loadError}
              </p>
              <button type="button" className="btn btn-outline btn-sm mt-3" onClick={loadMessages}>
                Try again
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-tint text-teal-text">
                <MessageCircle size={22} aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink">No messages yet</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-ink-faint">
                Send a message to {displayName} to coordinate pickup point, timing, or seat details.
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-live="polite">
              {messages.map((msg) => {
                const isMine = msg.sender_id === currentUserId
                const timestamp = formatMessageTimestamp(msg.created_at)
                return (
                  <li
                    key={msg.id}
                    className={cx('flex flex-col', isMine ? 'items-end' : 'items-start')}
                  >
                    <div
                      className={cx(
                        'max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words',
                        isMine
                          ? 'rounded-br-md bg-accent font-medium text-on-accent'
                          : 'rounded-bl-md border border-line bg-surface text-ink shadow-xs',
                      )}
                    >
                      {msg.content}
                    </div>
                    {timestamp && (
                      <span className="mt-1 px-1 text-[11px] font-medium text-ink-faint">
                        {timestamp}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Send error */}
        {sendError && (
          <div
            role="alert"
            className="flex items-center gap-2 border-t border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-700 dark:text-rose-400"
          >
            <CircleAlert size={14} className="shrink-0" aria-hidden="true" />
            <span className="flex-1">{sendError}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-line bg-surface px-4 py-3"
        >
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value)
              if (sendError) setSendError(null)
            }}
            onKeyDown={handleInputKeyDown}
            placeholder={`Message ${displayName}…`}
            aria-label={`Message ${displayName}`}
            maxLength={1000}
            disabled={sending}
            className="input flex-1 py-2.5"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="btn btn-primary h-10 shrink-0 px-3.5"
          >
            {sending ? <Spinner size={16} /> : <Send size={16} aria-hidden="true" />}
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </section>
    </div>
  )
}
