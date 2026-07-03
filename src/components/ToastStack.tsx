import type { Toast } from '../types'

function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed bottom-4 right-4 z-30 space-y-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-md border px-3 py-2 text-sm shadow-lg ${
            toast.variant === 'error'
              ? 'border-rose-400/40 bg-rose-500/20 text-rose-100'
              : toast.variant === 'success'
                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                : 'border-slate-600 bg-slate-800 text-slate-100'
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  )
}

export default ToastStack
