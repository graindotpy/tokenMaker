import { useEffect, useRef } from 'react'
import type { CSSProperties, RefObject } from 'react'
import type Konva from 'konva'
import type { KonvaEventObject } from 'konva/lib/Node'
import { Circle, Group, Image as KonvaImage, Layer, Line, Rect, Stage, Text, Transformer } from 'react-konva'
import { CENTER, clamp, flattenPoints, STAGE_SIZE } from '../utils'
import type { EditorState, MaskRegion, Point, ToolMode } from '../types'

type Props = {
  editor: EditorState
  imageElement: HTMLImageElement | null
  toolMode: ToolMode
  isDrawingRegion: boolean
  draftRegionPoints: Point[]
  cursorPoint: Point | null
  selectedRegion: MaskRegion | null
  selectedVertexIndex: number | null
  isPreviewMode: boolean
  stageRef: RefObject<Konva.Stage | null>
  previewImageNodeRef: RefObject<Konva.Image | null>
  imageNodeRef: RefObject<Konva.Image | null>
  transformerRef: RefObject<Konva.Transformer | null>
  onStageMouseMove: (event: KonvaEventObject<MouseEvent>) => void
  onStageMouseDown: (event: KonvaEventObject<MouseEvent>) => void
  onStageMouseLeave: () => void
  onCharacterDragStart: () => void
  onCharacterDragMove: (event: KonvaEventObject<DragEvent>) => void
  onCharacterDragEnd: (event: KonvaEventObject<DragEvent>) => void
  onCharacterTransformStart: () => void
  onCharacterTransform: (event: KonvaEventObject<Event>) => void
  onCharacterTransformEnd: () => void
  onSelectRegion: (regionId: string) => void
  onCloseRegion: () => void
  onVertexDragStart: (index: number) => void
  onVertexDragMove: (regionId: string, index: number, point: Point) => void
  onVertexDragEnd: (regionId: string, index: number, point: Point) => void
  onVertexSelect: (index: number) => void
}

function CanvasStage(props: Props) {
  const magnifierCanvasRef = useRef<HTMLCanvasElement>(null)
  const innerRadius = Math.max(20, props.editor.token.outerRadius - props.editor.token.ringThickness)
  const showOverflow = props.editor.mask.regions.some((region) => region.isClosed && region.points.length > 2)
  const showMagnifier = !props.isPreviewMode && props.toolMode === 'mask' && props.isDrawingRegion && !!props.cursorPoint

  const MAGNIFIER_SIZE = 140
  const MAGNIFIER_ZOOM = 8
  const MAGNIFIER_MARGIN = 8
  const MAGNIFIER_OFFSET_X = 24
  const MAGNIFIER_OFFSET_Y = 24
  const sampleSize = Math.max(1, Math.floor(MAGNIFIER_SIZE / MAGNIFIER_ZOOM))

  const magnifierPosition = props.cursorPoint
    ? {
        x: clamp(props.cursorPoint.x + MAGNIFIER_OFFSET_X, MAGNIFIER_MARGIN, STAGE_SIZE - MAGNIFIER_SIZE - MAGNIFIER_MARGIN),
        y: clamp(
          props.cursorPoint.y - MAGNIFIER_SIZE - MAGNIFIER_OFFSET_Y,
          MAGNIFIER_MARGIN,
          STAGE_SIZE - MAGNIFIER_SIZE - MAGNIFIER_MARGIN,
        ),
      }
    : null

  const magnifierStyle: CSSProperties = {
    left: magnifierPosition?.x ?? 0,
    top: magnifierPosition?.y ?? 0,
    width: MAGNIFIER_SIZE,
    height: MAGNIFIER_SIZE,
  }

  useEffect(() => {
    if (!showMagnifier || !props.cursorPoint || !props.stageRef.current || !magnifierCanvasRef.current) {
      return
    }

    const sourceX = Math.floor(props.cursorPoint.x - sampleSize / 2)
    const sourceY = Math.floor(props.cursorPoint.y - sampleSize / 2)
    const sourceCanvas = props.stageRef.current.toCanvas({
      x: sourceX,
      y: sourceY,
      width: sampleSize,
      height: sampleSize,
      pixelRatio: 1,
    })

    const targetCanvas = magnifierCanvasRef.current
    const ctx = targetCanvas.getContext('2d')
    if (!ctx) {
      return
    }
    ctx.clearRect(0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(sourceCanvas, 0, 0, sampleSize, sampleSize, 0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE)

    const center = MAGNIFIER_SIZE / 2
    const centerOffset = center + 0.5

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(centerOffset, 0)
    ctx.lineTo(centerOffset, MAGNIFIER_SIZE)
    ctx.moveTo(0, centerOffset)
    ctx.lineTo(MAGNIFIER_SIZE, centerOffset)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.95)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(centerOffset, 0)
    ctx.lineTo(centerOffset, MAGNIFIER_SIZE)
    ctx.moveTo(0, centerOffset)
    ctx.lineTo(MAGNIFIER_SIZE, centerOffset)
    ctx.stroke()
  })

  const checkerRects = [] as Array<{ x: number; y: number; light: boolean }>
  if (props.editor.ui.checkerBackground && !props.isPreviewMode) {
    const cellSize = 40
    const cellCount = Math.ceil(STAGE_SIZE / cellSize)
    for (let row = 0; row < cellCount; row += 1) {
      for (let col = 0; col < cellCount; col += 1) {
        checkerRects.push({ x: col * cellSize, y: row * cellSize, light: (row + col) % 2 === 0 })
      }
    }
  }

  return (
    <div className="relative mx-auto w-fit overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-2xl shadow-black/50">
      <Stage
        ref={props.stageRef}
        width={STAGE_SIZE}
        height={STAGE_SIZE}
        onMouseMove={props.isPreviewMode ? undefined : props.onStageMouseMove}
        onMouseDown={props.isPreviewMode ? undefined : props.onStageMouseDown}
        onMouseLeave={props.isPreviewMode ? undefined : props.onStageMouseLeave}
      >
        <Layer listening={false}>
          {checkerRects.map((rect) => (
            <Rect
              key={`${rect.x}_${rect.y}`}
              x={rect.x}
              y={rect.y}
              width={40}
              height={40}
              fill={rect.light ? '#111827' : '#0b1220'}
            />
          ))}
        </Layer>

        <Layer>
          {props.imageElement && (
            <KonvaImage
              ref={props.previewImageNodeRef}
              image={props.imageElement}
              x={props.editor.character.x}
              y={props.editor.character.y}
              offsetX={props.imageElement.width / 2}
              offsetY={props.imageElement.height / 2}
              scaleX={props.editor.character.scale}
              scaleY={props.editor.character.scale}
              rotation={props.editor.character.rotation}
              listening={false}
              visible={!props.isPreviewMode}
            />
          )}

          <Group
            clipFunc={(ctx) => {
              ctx.beginPath()
              ctx.arc(CENTER, CENTER, innerRadius, 0, Math.PI * 2)
              ctx.closePath()
            }}
          >
            {props.imageElement && (
              <KonvaImage
                ref={props.imageNodeRef}
                image={props.imageElement}
                x={props.editor.character.x}
                y={props.editor.character.y}
                offsetX={props.imageElement.width / 2}
                offsetY={props.imageElement.height / 2}
                scaleX={props.editor.character.scale}
                scaleY={props.editor.character.scale}
                rotation={props.editor.character.rotation}
                draggable={!props.isDrawingRegion && !props.isPreviewMode}
                onDragStart={props.onCharacterDragStart}
                onDragMove={props.onCharacterDragMove}
                onDragEnd={props.onCharacterDragEnd}
                onTransformStart={props.onCharacterTransformStart}
                onTransform={props.onCharacterTransform}
                onTransformEnd={props.onCharacterTransformEnd}
              />
            )}
          </Group>

          <Circle
            x={CENTER}
            y={CENTER}
            radius={props.editor.token.outerRadius - props.editor.token.ringThickness / 2}
            stroke={props.editor.token.ringColor}
            strokeWidth={props.editor.token.ringThickness}
            listening={false}
          />

          {props.imageElement && showOverflow && (
            <Group
              listening={false}
              clipFunc={(ctx) => {
                ctx.beginPath()
                props.editor.mask.regions.forEach((region) => {
                  if (!region.isClosed || region.points.length < 3) {
                    return
                  }
                  ctx.moveTo(region.points[0].x, region.points[0].y)
                  for (let i = 1; i < region.points.length; i += 1) {
                    ctx.lineTo(region.points[i].x, region.points[i].y)
                  }
                  ctx.closePath()
                })
              }}
            >
              <KonvaImage
                image={props.imageElement}
                x={props.editor.character.x}
                y={props.editor.character.y}
                offsetX={props.imageElement.width / 2}
                offsetY={props.imageElement.height / 2}
                scaleX={props.editor.character.scale}
                scaleY={props.editor.character.scale}
                rotation={props.editor.character.rotation}
                listening={false}
              />
            </Group>
          )}

          {props.toolMode === 'move' && props.imageElement && !props.isPreviewMode && (
            <Transformer
              ref={props.transformerRef}
              rotateEnabled={props.editor.ui.rotateEnabled}
              enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
              flipEnabled={false}
              borderStroke="#22d3ee"
              anchorStroke="#22d3ee"
              anchorFill="#0f172a"
              anchorSize={10}
              keepRatio
            />
          )}
        </Layer>

        <Layer>
          {!props.isPreviewMode && props.toolMode === 'mask' &&
            props.editor.mask.regions.map((region) => (
              <Line
                key={region.id}
                points={flattenPoints(region.points)}
                closed={region.isClosed}
                fill={props.editor.mask.selectedRegionId === region.id ? 'rgba(34, 211, 238, 0.18)' : 'rgba(148, 163, 184, 0.12)'}
                stroke={props.editor.mask.selectedRegionId === region.id ? '#22d3ee' : '#94a3b8'}
                strokeWidth={props.editor.mask.selectedRegionId === region.id ? 2.5 : 1.5}
                onClick={(event) => {
                  event.cancelBubble = true
                  props.onSelectRegion(region.id)
                }}
              />
            ))}

          {!props.isPreviewMode && props.toolMode === 'mask' && props.isDrawingRegion && props.draftRegionPoints.length > 0 && (
            <>
              <Line
                points={flattenPoints(
                  props.cursorPoint
                    ? [...props.draftRegionPoints, { x: props.cursorPoint.x, y: props.cursorPoint.y }]
                    : props.draftRegionPoints,
                )}
                stroke="#22d3ee"
                strokeWidth={2}
                lineCap="round"
                lineJoin="round"
                dash={[6, 6]}
              />
              {props.draftRegionPoints.map((point, index) => (
                <Circle
                  key={`draft-point-${index}`}
                  x={point.x}
                  y={point.y}
                  radius={index === 0 ? 7 : 5}
                  fill={index === 0 ? '#22d3ee' : '#0f172a'}
                  stroke="#22d3ee"
                  strokeWidth={2}
                  onMouseDown={(event) => {
                    if (index === 0 && props.draftRegionPoints.length >= 3) {
                      event.cancelBubble = true
                      props.onCloseRegion()
                    }
                  }}
                />
              ))}
            </>
          )}

          {!props.isPreviewMode && props.toolMode === 'mask' && props.selectedRegion && !props.isDrawingRegion &&
            props.selectedRegion.points.map((point, index) => (
              <Circle
                key={`${props.selectedRegion?.id}_vertex_${index}`}
                x={point.x}
                y={point.y}
                radius={props.selectedVertexIndex === index ? 7 : 6}
                fill={props.selectedVertexIndex === index ? '#22d3ee' : '#0f172a'}
                stroke="#22d3ee"
                strokeWidth={2}
                draggable
                onDragStart={() => props.onVertexDragStart(index)}
                onDragMove={(event) => {
                  const pos = event.target.position()
                  props.onVertexDragMove(props.selectedRegion!.id, index, { x: pos.x, y: pos.y })
                }}
                onDragEnd={(event) => {
                  const pos = event.target.position()
                  props.onVertexDragEnd(props.selectedRegion!.id, index, { x: pos.x, y: pos.y })
                }}
                onMouseDown={(event) => {
                  event.cancelBubble = true
                  props.onVertexSelect(index)
                }}
              />
            ))}

          {!props.editor.character.src && !props.isPreviewMode && (
            <Text
              x={CENTER - 220}
              y={CENTER - 40}
              width={440}
              align="center"
              text="Import an image to start. Then move/scale it and use Pen Tool > Add Region to create overflow."
              fill="#cbd5e1"
              fontSize={20}
              lineHeight={1.4}
            />
          )}
        </Layer>
      </Stage>
      {showMagnifier && magnifierPosition && (
        <div
          className="pointer-events-none absolute rounded-full border-2 border-cyan-300/90 bg-slate-950/90 shadow-lg shadow-cyan-400/20"
          style={magnifierStyle}
        >
          <canvas ref={magnifierCanvasRef} width={MAGNIFIER_SIZE} height={MAGNIFIER_SIZE} className="h-full w-full rounded-full" />
        </div>
      )}
    </div>
  )
}

export default CanvasStage
