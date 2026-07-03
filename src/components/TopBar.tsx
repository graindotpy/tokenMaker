import { Download, Eye, ImagePlus, Redo2, RotateCw, Undo2 } from 'lucide-react'

type Props = {
  canUndo: boolean
  canRedo: boolean
  onImport: () => void
  onUndo: () => void
  onRedo: () => void
  onResetView: () => void
  onExport: () => void
  isPreviewMode: boolean
  onTogglePreview: () => void
}

function TopBar(props: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1600px] items-center gap-2 px-4 py-3">
        <h1 className="mr-auto text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">DnD Token Maker</h1>
        <button onClick={props.onImport} className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"><ImagePlus size={16} />Import Image</button>
        <button onClick={props.onUndo} disabled={!props.canUndo} className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><Undo2 size={16} />Undo</button>
        <button onClick={props.onRedo} disabled={!props.canRedo} className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"><Redo2 size={16} />Redo</button>
        <button onClick={props.onResetView} className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"><RotateCw size={16} />Reset View</button>
        <button
          onClick={props.onTogglePreview}
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
            props.isPreviewMode
              ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
              : 'border-slate-700 bg-slate-800 hover:bg-slate-700'
          }`}
        >
          <Eye size={16} />
          Toggle Preview
        </button>
        <button onClick={props.onExport} className="inline-flex items-center gap-2 rounded-md border border-cyan-500 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-200 hover:bg-cyan-500/20"><Download size={16} />Export</button>
      </div>
    </header>
  )
}

export default TopBar
