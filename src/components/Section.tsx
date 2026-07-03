import type { ReactNode } from 'react'

function Section({
  title,
  defaultOpen = true,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details open={defaultOpen} className="rounded-lg border border-slate-700/70 bg-slate-900/60 p-3">
      <summary className="cursor-pointer select-none text-sm font-semibold text-slate-100">{title}</summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  )
}

export default Section
