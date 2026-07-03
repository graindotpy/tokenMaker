export type ToolMode = 'move' | 'mask'

export type Point = {
  x: number
  y: number
}

export type MaskRegion = {
  id: string
  points: Point[]
  isClosed: boolean
}

export type EditorState = {
  token: {
    outerRadius: number
    ringThickness: number
    ringColor: string
  }
  character: {
    src: string | null
    x: number
    y: number
    scale: number
    rotation: number
  }
  mask: {
    regions: MaskRegion[]
    selectedRegionId: string | null
  }
  ui: {
    rotateEnabled: boolean
    checkerBackground: boolean
  }
  exportSize: 256 | 512 | 1024
}

export type Toast = {
  id: string
  message: string
  variant: 'info' | 'error' | 'success'
}
