import { type BoardRecordWithId } from './BoardRecord'
import { type Piece } from './Piece'

export type Difficulty = 'easy' | 'normal' | 'hard'

export interface SoloSettings {
  difficulty: Difficulty
  /** Black always moves first, so `black` means the player goes first. */
  playerPiece: Piece
}

export interface SoloMatch extends SoloSettings {
  id: string
  records: BoardRecordWithId[]
}
