import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import CanvasStage from './components/CanvasStage'
import ControlsPanel from './components/ControlsPanel'
import ResizeScrubber from './components/ResizeScrubber'
import ToastStack from './components/ToastStack'
import TopBar from './components/TopBar'
import { useHistoryState } from './hooks/useHistoryState'
import type { EditorState, Point, Toast, ToolMode } from './types'
import { CENTER, cloneState, clamp, initialEditorState, uid } from './utils'

function App() {
  const { history, commit, preview, commitFrom, undo, redo } = useHistoryState(initialEditorState)
  const [toolMode, setToolMode] = useState<ToolMode>('move')
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null)
  const [draftRegionPoints, setDraftRegionPoints] = useState<Point[]>([])
  const [isDrawingRegion, setIsDrawingRegion] = useState(false)
  const [cursorPoint, setCursorPoint] = useState<Point | null>(null)
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [isPreviewMode, setIsPreviewMode] = useState(false)
  const [resizeOffset, setResizeOffset] = useState(0)

  const editor = history.present
  const selectedRegion = editor.mask.regions.find((region) => region.id === editor.mask.selectedRegionId) ?? null
  const innerRadius = Math.max(20, editor.token.outerRadius - editor.token.ringThickness)

  const stageRef = useRef<Konva.Stage>(null)
  const previewImageNodeRef = useRef<Konva.Image>(null)
  const imageNodeRef = useRef<Konva.Image>(null)
  const transformerRef = useRef<Konva.Transformer>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const charGestureRef = useRef<EditorState | null>(null)
  const maskGestureRef = useRef<EditorState | null>(null)
  const resizeGestureRef = useRef<EditorState | null>(null)
  const resizeOffsetRef = useRef(0)
  const resizeRafRef = useRef<number | null>(null)
  const resizeLastTimeRef = useRef<number | null>(null)
  const isResizingRef = useRef(false)
  const editorRef = useRef(editor)

  useEffect(() => {
    editorRef.current = editor
  }, [editor])

  const stopResizeLoop = useCallback(() => {
    if (resizeRafRef.current !== null) {
      window.cancelAnimationFrame(resizeRafRef.current)
      resizeRafRef.current = null
    }
    resizeLastTimeRef.current = null
    isResizingRef.current = false
  }, [])

  const runResizeLoop = useCallback((timestamp: number) => {
    if (!isResizingRef.current) {
      return
    }
    if (resizeLastTimeRef.current === null) {
      resizeLastTimeRef.current = timestamp
    }
    const elapsedSeconds = Math.min((timestamp - resizeLastTimeRef.current) / 1000, 0.08)
    resizeLastTimeRef.current = timestamp

    const offset = resizeOffsetRef.current
    const strength = Math.abs(offset)
    if (strength > 0.001) {
      const direction = offset < 0 ? 1 : -1
      const velocity = 0.2 + strength * strength * 7
      const multiplier = Math.exp(direction * velocity * elapsedSeconds)
      const currentScale = editorRef.current.character.scale
      const nextScale = clamp(currentScale * multiplier, 0.03, 30)
      if (Math.abs(nextScale - currentScale) > 0.000001) {
        preview((state) => {
          state.character.scale = nextScale
          return state
        })
      }
    }

    resizeRafRef.current = window.requestAnimationFrame(runResizeLoop)
  }, [preview])

  const startResize = useCallback(() => {
    if (!imageElement || isPreviewMode || isResizingRef.current) {
      return
    }
    resizeGestureRef.current = cloneState(editorRef.current)
    isResizingRef.current = true
    resizeLastTimeRef.current = null
    resizeRafRef.current = window.requestAnimationFrame(runResizeLoop)
  }, [imageElement, isPreviewMode, runResizeLoop])

  const stopResize = useCallback(() => {
    if (!isResizingRef.current) {
      return
    }
    stopResizeLoop()
    setResizeOffset(0)
    resizeOffsetRef.current = 0
    commitFrom(resizeGestureRef.current, (state) => state)
    resizeGestureRef.current = null
  }, [commitFrom, stopResizeLoop])

  useEffect(() => stopResizeLoop, [stopResizeLoop])

  const pushToast = useCallback((message: string, variant: Toast['variant'] = 'info') => {
    const id = uid('toast')
    setToasts((prev) => [...prev, { id, message, variant }])
    window.setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), 3200)
  }, [])

  useEffect(() => {
    if (!editor.character.src) {
      setImageElement(null)
      return
    }
    const image = new window.Image()
    image.onload = () => setImageElement(image)
    image.onerror = () => pushToast('Failed to load image source.', 'error')
    image.src = editor.character.src
  }, [editor.character.src, pushToast])

  useEffect(() => {
    if (!transformerRef.current || !imageNodeRef.current) {
      return
    }
    if (!imageElement || toolMode !== 'move') {
      transformerRef.current.nodes([])
      transformerRef.current.getLayer()?.batchDraw()
      return
    }
    transformerRef.current.nodes([imageNodeRef.current])
    transformerRef.current.getLayer()?.batchDraw()
  }, [imageElement, toolMode, editor.ui.rotateEnabled])

  const computeFitScale = useCallback(() => {
    if (!imageElement) {
      return 1
    }
    return (innerRadius * 2) / Math.max(imageElement.width, imageElement.height)
  }, [imageElement, innerRadius])

  const computeFillScale = useCallback(() => {
    if (!imageElement) {
      return 1
    }
    return (innerRadius * 2) / Math.min(imageElement.width, imageElement.height)
  }, [imageElement, innerRadius])

  const onImport = useCallback(() => fileInputRef.current?.click(), [])

  const onFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!file) {
      return
    }
    if (!file.type.startsWith('image/')) {
      pushToast('Please choose PNG/JPG/WebP.', 'error')
      return
    }
    const url = URL.createObjectURL(file)
    const probe = new window.Image()
    probe.onload = () => {
      if (probe.width > 12000 || probe.height > 12000) {
        URL.revokeObjectURL(url)
        pushToast('Image is too large (max 12000px).', 'error')
        return
      }
      const scale = (innerRadius * 2) / Math.max(probe.width, probe.height)
      commit((state) => {
        if (state.character.src?.startsWith('blob:')) {
          URL.revokeObjectURL(state.character.src)
        }
        state.character.src = url
        state.character.x = CENTER
        state.character.y = CENTER
        state.character.scale = scale
        state.character.rotation = 0
        return state
      })
      setToolMode('move')
      pushToast('Image imported.', 'success')
    }
    probe.onerror = () => {
      URL.revokeObjectURL(url)
      pushToast('Failed to read image file.', 'error')
    }
    probe.src = url
  }, [commit, innerRadius, pushToast])

  const onExport = useCallback(() => {
    if (!stageRef.current) {
      return
    }
    const previewNode = previewImageNodeRef.current
    const wasPreviewVisible = previewNode?.visible() ?? false
    const overflowRadius = editor.mask.regions.reduce((maxRadius, region) => {
      if (!region.isClosed || region.points.length < 3) {
        return maxRadius
      }
      const regionMax = region.points.reduce((pointMax, point) => {
        const dx = point.x - CENTER
        const dy = point.y - CENTER
        return Math.max(pointMax, Math.hypot(dx, dy))
      }, 0)
      return Math.max(maxRadius, regionMax)
    }, editor.token.outerRadius)
    const exportRadius = Math.min(450, Math.ceil(overflowRadius + 2))
    const diameter = exportRadius * 2
    const x = CENTER - exportRadius
    const y = CENTER - exportRadius
    const pixelRatio = editor.exportSize / diameter
    let dataUrl = ''
    try {
      if (previewNode) {
        previewNode.visible(false)
        previewNode.getLayer()?.batchDraw()
      }
      dataUrl = stageRef.current.toDataURL({ mimeType: 'image/png', x, y, width: diameter, height: diameter, pixelRatio })
    } finally {
      if (previewNode) {
        previewNode.visible(wasPreviewVisible)
        previewNode.getLayer()?.batchDraw()
      }
    }
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `token_${Date.now()}_${editor.exportSize}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }, [editor.exportSize, editor.mask.regions, editor.token.outerRadius])

  const onCloseRegion = useCallback(() => {
    if (draftRegionPoints.length < 3) {
      pushToast('Need at least 3 points.', 'error')
      return
    }
    const id = uid('region')
    commit((state) => {
      state.mask.regions.push({ id, points: draftRegionPoints, isClosed: true })
      state.mask.selectedRegionId = id
      return state
    })
    setDraftRegionPoints([])
    setIsDrawingRegion(false)
    setSelectedVertexIndex(null)
  }, [commit, draftRegionPoints, pushToast])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.ctrlKey || event.metaKey
      if (meta && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) {
          redo()
        } else {
          undo()
        }
        return
      }
      if (toolMode === 'mask' && isDrawingRegion && event.key === 'Enter') {
        event.preventDefault()
        onCloseRegion()
        return
      }
      if (toolMode === 'mask' && isDrawingRegion && event.key === 'Escape') {
        event.preventDefault()
        setIsDrawingRegion(false)
        setDraftRegionPoints([])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isDrawingRegion, onCloseRegion, redo, toolMode, undo])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFileChange} className="hidden" />
      <TopBar
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onImport={onImport}
        onUndo={undo}
        onRedo={redo}
        onResetView={() => {
          if (!imageElement) {
            return
          }
          const scale = computeFitScale()
          commit((state) => {
            state.character.x = CENTER
            state.character.y = CENTER
            state.character.scale = scale
            state.character.rotation = 0
            return state
          })
        }}
        onExport={onExport}
        isPreviewMode={isPreviewMode}
        onTogglePreview={() => setIsPreviewMode((current) => !current)}
      />

      <main className="mx-auto grid w-full max-w-[1600px] grid-cols-1 gap-4 p-4 lg:grid-cols-[320px_1fr]">
        <ControlsPanel
          editor={editor}
          toolMode={toolMode}
          selectedRegion={selectedRegion}
          scalePercent={`${Math.round(editor.character.scale * 100)}%`}
          offsetText={`${Math.round(editor.character.x - CENTER)}, ${Math.round(editor.character.y - CENTER)}`}
          onSetTool={setToolMode}
          onChangeOuterRadius={(outerRadius) => commit((state) => {
            const nextOuterRadius = clamp(Math.round(outerRadius), 180, 430)
            state.token.outerRadius = nextOuterRadius
            state.token.ringThickness = clamp(state.token.ringThickness, 8, nextOuterRadius - 20)
            return state
          })}
          onChangeRingThickness={(ringThickness) => commit((state) => {
            state.token.ringThickness = clamp(Math.round(ringThickness), 8, state.token.outerRadius - 20)
            return state
          })}
          onChangeRingColor={(ringColor) => commit((state) => {
            state.token.ringColor = ringColor
            return state
          })}
          onToggleRotate={(rotateEnabled) => commit((state) => {
            state.ui.rotateEnabled = rotateEnabled
            return state
          })}
          onFit={() => {
            if (!imageElement) return
            const scale = computeFitScale()
            commit((state) => {
              state.character.scale = scale
              state.character.x = CENTER
              state.character.y = CENTER
              return state
            })
          }}
          onFill={() => {
            if (!imageElement) return
            const scale = computeFillScale()
            commit((state) => {
              state.character.scale = scale
              state.character.x = CENTER
              state.character.y = CENTER
              return state
            })
          }}
          onResetCharacter={() => {
            if (!imageElement) return
            const scale = computeFitScale()
            commit((state) => {
              state.character.x = CENTER
              state.character.y = CENTER
              state.character.scale = scale
              state.character.rotation = 0
              return state
            })
          }}
          onBeginRegion={() => {
            setToolMode('mask')
            setIsDrawingRegion(true)
            setDraftRegionPoints([])
            setSelectedVertexIndex(null)
          }}
          onDeleteRegion={() => {
            if (!selectedRegion) return
            commit((state) => {
              state.mask.regions = state.mask.regions.filter((region) => region.id !== selectedRegion.id)
              state.mask.selectedRegionId = state.mask.regions[0]?.id ?? null
              return state
            })
          }}
          onSelectRegion={(regionId) => commit((state) => {
            state.mask.selectedRegionId = regionId
            return state
          })}
          onExportSize={(exportSize) => commit((state) => {
            state.exportSize = exportSize
            return state
          })}
          onToggleChecker={(checkerBackground) => commit((state) => {
            state.ui.checkerBackground = checkerBackground
            return state
          })}
          onExport={onExport}
          isDrawingRegion={isDrawingRegion}
        />

        <section className="relative rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-3">
          <CanvasStage
            editor={editor}
            imageElement={imageElement}
            toolMode={toolMode}
            isDrawingRegion={isDrawingRegion}
            draftRegionPoints={draftRegionPoints}
            cursorPoint={cursorPoint}
            selectedRegion={selectedRegion}
            selectedVertexIndex={selectedVertexIndex}
            isPreviewMode={isPreviewMode}
            stageRef={stageRef}
            previewImageNodeRef={previewImageNodeRef}
            imageNodeRef={imageNodeRef}
            transformerRef={transformerRef}
            onStageMouseMove={(event: KonvaEventObject<MouseEvent>) => {
              const pointer = event.target.getStage()?.getPointerPosition()
              if (pointer) setCursorPoint({ x: pointer.x, y: pointer.y })
            }}
            onStageMouseDown={() => {
              if (toolMode !== 'mask' || !isDrawingRegion || !stageRef.current) return
              const point = stageRef.current.getPointerPosition()
              if (!point) return
              setDraftRegionPoints((prev) => [...prev, { x: point.x, y: point.y }])
            }}
            onStageMouseLeave={() => {
              setCursorPoint(null)
            }}
            onCharacterDragStart={() => { charGestureRef.current = cloneState(editor) }}
            onCharacterDragMove={(event: KonvaEventObject<DragEvent>) => {
              const pos = event.target.position()
              preview((state) => {
                state.character.x = pos.x
                state.character.y = pos.y
                return state
              })
            }}
            onCharacterDragEnd={(event: KonvaEventObject<DragEvent>) => {
              const pos = event.target.position()
              commitFrom(charGestureRef.current, (state) => {
                state.character.x = pos.x
                state.character.y = pos.y
                return state
              })
              charGestureRef.current = null
            }}
            onCharacterTransformStart={() => { charGestureRef.current = cloneState(editor) }}
            onCharacterTransform={(event: KonvaEventObject<Event>) => {
              if (!previewImageNodeRef.current) return
              const node = event.target
              previewImageNodeRef.current.x(node.x())
              previewImageNodeRef.current.y(node.y())
              previewImageNodeRef.current.scaleX(node.scaleX())
              previewImageNodeRef.current.scaleY(node.scaleY())
              previewImageNodeRef.current.rotation(node.rotation())
              previewImageNodeRef.current.getLayer()?.batchDraw()
            }}
            onCharacterTransformEnd={() => {
              if (!imageNodeRef.current) return
              const node = imageNodeRef.current
              const nextScale = clamp(Math.abs(node.scaleX()), 0.03, 30)
              const rotation = node.rotation()
              const pos = node.position()
              node.scaleX(1)
              node.scaleY(1)
              commitFrom(charGestureRef.current, (state) => {
                state.character.scale = nextScale
                state.character.rotation = rotation
                state.character.x = pos.x
                state.character.y = pos.y
                return state
              })
              charGestureRef.current = null
            }}
            onSelectRegion={(regionId) => commit((state) => {
              state.mask.selectedRegionId = regionId
              return state
            })}
            onCloseRegion={onCloseRegion}
            onVertexDragStart={(index) => {
              maskGestureRef.current = cloneState(editor)
              setSelectedVertexIndex(index)
            }}
            onVertexDragMove={(regionId, index, point) => preview((state) => {
              const region = state.mask.regions.find((r) => r.id === regionId)
              if (region) region.points[index] = point
              return state
            })}
            onVertexDragEnd={(regionId, index, point) => {
              commitFrom(maskGestureRef.current, (state) => {
                const region = state.mask.regions.find((r) => r.id === regionId)
                if (region) region.points[index] = point
                return state
              })
              maskGestureRef.current = null
            }}
            onVertexSelect={setSelectedVertexIndex}
          />

          <ResizeScrubber
            disabled={!imageElement || isPreviewMode}
            offset={resizeOffset}
            onOffsetChange={(offset) => {
              const next = clamp(offset, -1, 1)
              resizeOffsetRef.current = next
              setResizeOffset(next)
            }}
            onStart={startResize}
            onEnd={stopResize}
          />
        </section>
      </main>
      <ToastStack toasts={toasts} />
    </div>
  )
}

export default App
