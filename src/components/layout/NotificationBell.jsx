import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/rides'
import { cx } from '@/lib/format'

function relativeTime(iso) {
  if (!iso) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

/**
 * Compact Navbar notification bell with unread badge, dark-obsidian dropdown,
 * and live Supabase Realtime postgres_changes subscription.
 */
export default function NotificationBell({ userId }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const rootRef = useRef(null)

  useEffect(() => {
    if (!userId) return undefined
    let active = true

    fetchNotifications(userId).then(({ notifications: rows }) => {
      if (active) setNotifications(rows)
    })

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const next = payload.new
          if (!next) return
          setNotifications((current) => [next, ...current.filter((n) => n.id !== next.id)].slice(0, 15))
        },
      )
      .subscribe((status, err) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error(`[NotificationBell] realtime subscription ${status}:`, err?.message ?? err)
        }
      })

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [userId])

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const handleMarkAllRead = async () => {
    if (!userId || unreadCount === 0) return
    setNotifications((current) => current.map((n) => ({ ...n, is_read: true })))
    await markAllNotificationsRead(userId)
  }

  const handleSelect = async (item) => {
    setOpen(false)
    if (!item.is_read) {
      setNotifications((current) => current.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)))
      await markNotificationRead(item.id)
    }
    if (item.link) navigate(item.link)
  }

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        className="relative grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface text-ink-soft transition-colors hover:bg-elevated hover:text-ink"
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-extrabold text-zinc-950 tabular-nums ring-2 ring-surface dark:ring-zinc-950">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Notifications"
          className="card absolute inset-x-3 top-full z-50 mt-2 w-auto max-h-[70vh] overflow-y-auto shadow-pop animate-pop-in sm:inset-x-auto sm:right-0 sm:w-96 sm:max-h-none sm:overflow-hidden dark:border-white/[0.08] dark:bg-[#121215]"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-text hover:underline"
              >
                <CheckCheck size={13} aria-hidden="true" />
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-line">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-ink-faint">
                No notifications yet — ride requests and updates will appear here live.
              </p>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelect(item)}
                  className={cx(
                    'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-elevated/70',
                    !item.is_read && 'bg-accent-tint/35',
                  )}
                >
                  <span
                    className={cx(
                      'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                      item.is_read ? 'bg-transparent' : 'bg-emerald-500',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-bold text-ink">{item.title}</p>
                      <span className="shrink-0 text-[11px] text-ink-faint tabular-nums">
                        {relativeTime(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{item.message}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
