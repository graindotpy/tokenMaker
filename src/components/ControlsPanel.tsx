import { useEffect, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import Section from './Section'
import type { EditorState, MaskRegion, ToolMode } from '../types'

type Props = {
  editor: EditorState
  toolMode: ToolMode
  selectedRegion: MaskRegion | null
  scalePercent: string
  offsetText: string
  onSetTool: (tool: ToolMode) => void
  onChangeOuterRadius: (value: number) => void
  onChangeRingThickness: (value: number) => void
  onChangeRingColor: (value: string) => void
  onToggleRotate: (value: boolean) => void
  onFit: () => void
  onFill: () => void
  onResetCharacter: () => void
  onBeginRegion: () => void
  onDeleteRegion: () => void
  onSelectRegion: (regionId: string) => void
  onExportSize: (value: EditorState['exportSize']) => void
  onToggleChecker: (value: boolean) => void
  onExport: () => void
  isDrawingRegion: boolean
}

function Label({ children }: { children: ReactNode }) {
  return <label className="text-xs font-medium uppercase tracking-wide text-slate-300">{children}</label>
}

function ControlsPanel(props: Props) {
  const maxRingThickness = Math.max(16, props.editor.token.outerRadius - 20)
  const [outerRadiusInput, setOuterRadiusInput] = useState(String(props.editor.token.outerRadius))
  const [ringThicknessInput, setRingThicknessInput] = useState(String(props.editor.token.ringThickness))

  useEffect(() => {
    setOuterRadiusInput(String(props.editor.token.outerRadius))
  }, [props.editor.token.outerRadius])

  useEffect(() => {
    setRingThicknessInput(String(props.editor.token.ringThickness))
  }, [props.editor.token.ringThickness])

  const commitOuterRadius = () => {
    const parsed = Number(outerRadiusInput)
    if (Number.isFinite(parsed)) {
      props.onChangeOuterRadius(parsed)
    }
    setOuterRadiusInput(String(props.editor.token.outerRadius))
  }

  const commitRingThickness = () => {
    const parsed = Number(ringThicknessInput)
    if (Number.isFinite(parsed)) {
      props.onChangeRingThickness(parsed)
    }
    setRingThicknessInput(String(props.editor.token.ringThickness))
  }

  const onNumberKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.currentTarget.blur()
    }
  }

  return (
    <aside className="space-y-3">
      <Section title="Token Border">
        <div className="space-y-2">
          <Label>Outer Radius</Label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={180}
              max={430}
              step={1}
              value={outerRadiusInput}
              onChange={(e) => setOuterRadiusInput(e.target.value)}
              onBlur={commitOuterRadius}
              onKeyDown={onNumberKeyDown}
              className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
            />
            <span className="text-xs text-slate-400">px</span>
          </div>
          <input
            type="range"
            min={180}
            max={430}
            value={props.editor.token.outerRadius}
            onChange={(e) => props.onChangeOuterRadius(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="space-y-2">
          <Label>Ring Thickness</Label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={8}
              max={maxRingThickness}
              step={1}
              value={ringThicknessInput}
              onChange={(e) => setRingThicknessInput(e.target.value)}
              onBlur={commitRingThickness}
              onKeyDown={onNumberKeyDown}
              className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
            />
            <span className="text-xs text-slate-400">px</span>
          </div>
          <input
            type="range"
            min={8}
            max={maxRingThickness}
            value={props.editor.token.ringThickness}
            onChange={(e) => props.onChangeRingThickness(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div className="space-y-2">
          <Label>Ring Color</Label>
          <input
            type="color"
            value={props.editor.token.ringColor}
            onChange={(e) => props.onChangeRingColor(e.target.value)}
            className="h-10 w-full rounded border border-slate-700 bg-slate-900"
          />
        </div>
      </Section>

      <Section title="Character Art">
        <div className="grid grid-cols-3 gap-2">
          <button onClick={props.onFit} className="rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800">Fit</button>
          <button onClick={props.onFill} className="rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800">Fill</button>
          <button onClick={props.onResetCharacter} className="rounded border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800">Reset</button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
          <div className="rounded bg-slate-800/70 p-2">Scale: {props.scalePercent}</div>
          <div className="rounded bg-slate-800/70 p-2">Offset: {props.offsetText}</div>
        </div>
        <label className="flex items-center justify-between rounded border border-slate-700 px-2 py-2 text-xs">
          <span>Enable Rotation Handle</span>
          <input
            type="checkbox"
            checked={props.editor.ui.rotateEnabled}
            onChange={(e) => props.onToggleRotate(e.target.checked)}
          />
        </label>
      </Section>

      <Section title="Mask / Overflow">
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => props.onSetTool('move')}
            className={`rounded border px-2 py-2 text-xs ${
              props.toolMode === 'move' ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200' : 'border-slate-700 hover:bg-slate-800'
            }`}
          >
            Move Tool
          </button>
          <button
            onClick={() => props.onSetTool('mask')}
            className={`rounded border px-2 py-2 text-xs ${
              props.toolMode === 'mask' ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200' : 'border-slate-700 hover:bg-slate-800'
            }`}
          >
            Pen Tool
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={props.onBeginRegion} className="rounded border border-slate-700 px-2 py-2 text-xs hover:bg-slate-800">Add Region</button>
          <button
            onClick={props.onDeleteRegion}
            disabled={!props.selectedRegion}
            className="rounded border border-slate-700 px-2 py-2 text-xs hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Delete Region
          </button>
        </div>
        {props.isDrawingRegion ? (
          <div className="rounded border border-cyan-500/30 bg-cyan-500/10 p-2 text-xs text-cyan-100">Click points. Enter closes, Esc cancels.</div>
        ) : (
          <div className="rounded border border-slate-700 p-2 text-xs text-slate-300">Select region to edit vertices.</div>
        )}
        <div className="max-h-40 space-y-1 overflow-auto rounded border border-slate-700 p-2">
          {props.editor.mask.regions.length === 0 ? (
            <p className="text-xs text-slate-400">No mask regions yet.</p>
          ) : (
            props.editor.mask.regions.map((region, index) => (
              <button
                key={region.id}
                onClick={() => props.onSelectRegion(region.id)}
                className={`flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs ${
                  props.editor.mask.selectedRegionId === region.id ? 'bg-cyan-500/20 text-cyan-100' : 'hover:bg-slate-800'
                }`}
              >
                <span>Region {index + 1}</span>
                <span>{region.points.length} pts</span>
              </button>
            ))
          )}
        </div>
      </Section>

      <Section title="Export">
        <div className="space-y-2">
          <Label>Output Size</Label>
          <select
            value={props.editor.exportSize}
            onChange={(e) => props.onExportSize(Number(e.target.value) as EditorState['exportSize'])}
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-2 text-sm"
          >
            <option value={256}>256</option>
            <option value={512}>512</option>
            <option value={1024}>1024</option>
          </select>
        </div>
        <label className="flex items-center justify-between rounded border border-slate-700 px-2 py-2 text-xs">
          <span>Checker Background</span>
          <input
            type="checkbox"
            checked={props.editor.ui.checkerBackground}
            onChange={(e) => props.onToggleChecker(e.target.checked)}
          />
        </label>
        <button onClick={props.onExport} className="w-full rounded border border-cyan-500 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-200 hover:bg-cyan-500/20">Export PNG</button>
      </Section>
    </aside>
  )
}

export default ControlsPanel
