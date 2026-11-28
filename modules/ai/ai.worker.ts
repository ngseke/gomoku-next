import { findMove, type Cells, type Color } from './engine'
import { type Difficulty } from '@/types/Solo'
import { type Position } from '@/types/Position'

export interface AiRequest {
  id: number
  cells: Cells
  color: Color
  difficulty: Difficulty
}

export interface AiResponse {
  id: number
  position: Position | null
}

addEventListener('message', (event: MessageEvent<AiRequest>) => {
  const { id, cells, color, difficulty } = event.data
  const position = findMove(cells, color, difficulty)
  const response: AiResponse = {
    id,
    position: position && { x: position.x, y: position.y },
  }
  postMessage(response)
})
