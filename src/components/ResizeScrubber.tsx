import { useCallback, useRef } from 'react'

type Props = {
  disabled: boolean
  offset: number
  onOffsetChange: (offset: number) => void
  onStart: () => void
  onEnd: () => void
}

const KNOB_TRAVEL_PX = 72

function ResizeScrubber(props: Props) {
  const pointerIdRef = useRef<number | null>(null)

  const clampOffset = (value: number) => Math.max(-1, Math.min(1, value))

  const offsetFromClientY = useCallback((clientY: number, element: HTMLDivElement) => {
    const rect = element.getBoundingClientRect()
    const centerY = rect.top + rect.height / 2
    return clampOffset((clientY - centerY) / KNOB_TRAVEL_PX)
  }, [])

  const endDrag = useCallback((currentTarget: HTMLDivElement) => {
    const pointerId = pointerIdRef.current
    pointerIdRef.current = null
    if (pointerId !== null && currentTarget.hasPointerCapture(pointerId)) {
      currentTarget.releasePointerCapture(pointerId)
    }
    props.onOffsetChange(0)
    props.onEnd()
  }, [props.onEnd, props.onOffsetChange])

  return (
    <div
      className={`pointer-events-auto absolute right-4 top-1/2 z-20 -translate-y-1/2 select-none ${props.disabled ? 'opacity-45' : 'opacity-100'}`}
      aria-disabled={props.disabled}
    >
      <div
        className="flex h-[220px] w-11 flex-col items-center justify-between rounded-full border border-slate-700 bg-slate-900/95 px-2 py-3 shadow-xl shadow-black/40"
        style={{ touchAction: 'none' }}
      >
        <span className="text-sm font-bold text-emerald-300">+</span>

        <div
          className="relative flex h-[160px] w-full items-center justify-center"
          onPointerDown={(event) => {
            if (props.disabled) {
              return
            }
            pointerIdRef.current = event.pointerId
            event.currentTarget.setPointerCapture(event.pointerId)
            props.onStart()
            props.onOffsetChange(offsetFromClientY(event.clientY, event.currentTarget))
          }}
          onPointerMove={(event) => {
            if (props.disabled || event.pointerId !== pointerIdRef.current) {
              return
            }
            props.onOffsetChange(offsetFromClientY(event.clientY, event.currentTarget))
          }}
          onPointerUp={(event) => {
            if (event.pointerId !== pointerIdRef.current) {
              return
            }
            endDrag(event.currentTarget)
          }}
          onPointerCancel={(event) => {
            if (event.pointerId !== pointerIdRef.current) {
              return
            }
            endDrag(event.currentTarget)
          }}
          onLostPointerCapture={(event) => {
            if (event.pointerId !== pointerIdRef.current) {
              return
            }
            endDrag(event.currentTarget)
          }}
        >
          <div className="pointer-events-none h-full w-1 rounded-full bg-slate-700" />
          <div
            className="pointer-events-none absolute h-4 w-8 rounded-full border border-cyan-300/80 bg-cyan-300/30"
            style={{ transform: `translateY(${props.offset * KNOB_TRAVEL_PX}px)` }}
          />
          <div className="pointer-events-none absolute h-0.5 w-7 bg-slate-300/80" />
        </div>

        <span className="text-sm font-bold text-rose-300">-</span>
      </div>
    </div>
  )
}

export default ResizeScrubber
