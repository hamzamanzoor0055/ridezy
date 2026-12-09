import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { CircleCheck, CircleAlert, Info } from 'lucide-react'

const ToastContext = createContext(null)

const ICONS = {
  success: CircleCheck,
  error: CircleAlert,
  info: Info,
}

const STYLES = {
  success: 'text-emerald-500',
  error: 'text-rose-500',
  info: 'text-teal',
}

/** How long a toast stays on screen. */
const DURATION = 4200

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const show = useCallback((message, type = 'success') => {
    if (!message) return
    const id = ++counter.current
    setToasts((current) => [...current.slice(-2), { id, message, type }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, DURATION)
  }, [])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[1300] flex flex-col items-center gap-2 px-4 sm:bottom-6"
        aria-live="polite"
      >
        {toasts.map(({ id, message, type }) => {
          const Icon = ICONS[type] ?? Info
          return (
            <div
              key={id}
              role="status"
              className="card pointer-events-auto flex w-full max-w-sm items-start gap-3 px-4 py-3 shadow-pop animate-pop-in"
            >
              <Icon size={20} className={`mt-0.5 shrink-0 ${STYLES[type] ?? STYLES.info}`} aria-hidden="true" />
              <p className="flex-1 text-sm font-medium text-ink">{message}</p>
              <button
                type="button"
                onClick={() => dismiss(id)}
                aria-label="Dismiss"
                className="-mr-1 -mt-1 rounded-lg p-1 text-ink-faint hover:bg-elevated hover:text-ink"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>')
  return context
}
