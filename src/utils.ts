import type { EditorState, Point } from './types'

export const STAGE_SIZE = 900
export const CENTER = STAGE_SIZE / 2

export const initialEditorState: EditorState = {
  token: {
    outerRadius: 320,
    ringThickness: 44,
    ringColor: '#d4af37',
  },
  character: {
    src: null,
    x: CENTER,
    y: CENTER,
    scale: 1,
    rotation: 0,
  },
  mask: {
    regions: [],
    selectedRegionId: null,
  },
  ui: {
    rotateEnabled: false,
    checkerBackground: false,
  },
  exportSize: 512,
}

export function cloneState<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function statesEqual<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function flattenPoints(points: Point[]): number[] {
  return points.flatMap((point) => [point.x, point.y])
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
