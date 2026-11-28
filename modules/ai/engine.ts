import { type Difficulty } from '@/types/Solo'
import { type Position } from '@/types/Position'

/**
 * A heuristic Gomoku (free-style, no forbidden moves) engine.
 *
 * Every empty cell near existing stones is scored by the line patterns it
 * would form for both sides (attack + defense). Line patterns are classified
 * once per 9-cell neighbourhood and memoized, so the lookup is O(1) per
 * direction. This module is pure and runs inside a Web Worker.
 */

export const SIZE = 15
export const EMPTY = 0
export const BLACK = 1
export const WHITE = 2
export type Color = typeof BLACK | typeof WHITE

/** Flat board where `cells[x * SIZE + y]` is `EMPTY`, `BLACK` or `WHITE`. */
export type Cells = ArrayLike<number>

const NONE = 0
const ONE = 1
const TWO = 2
const OPEN_TWO = 3
const THREE = 4
const OPEN_THREE = 5
const FOUR = 6
const OPEN_FOUR = 7
const FIVE = 8

const directions: Array<[number, number]> = [[1, 0], [0, 1], [1, 1], [1, -1]]
const neighbourOffsets = [-4, -3, -2, -1, 1, 2, 3, 4]
/** Maps the 8 encoded neighbours to their slot in a 9-cell line. */
const lineSlots = [0, 1, 2, 3, 5, 6, 7, 8]

// In a line: 0 = empty, 1 = own stone, 2 = blocked (opponent or edge).
function hasFive (line: number[]) {
  for (let start = 0; start <= 4; start++) {
    let isFive = true
    for (let i = start; i < start + 5; i++) {
      if (line[i] !== 1) {
        isFive = false
        break
      }
    }
    if (isFive) return true
  }
  return false
}

/** Number of distinct empty cells that complete a five through the center. */
function countWinningPoints (line: number[]) {
  let count = 0
  for (let i = 0; i < 9; i++) {
    if (line[i] !== 0) continue
    line[i] = 1
    if (hasFive(line)) count++
    line[i] = 0
  }
  return count
}

function isAlive (line: number[]) {
  for (let start = 0; start <= 4; start++) {
    let isOpen = true
    for (let i = start; i < start + 5; i++) {
      if (line[i] === 2) {
        isOpen = false
        break
      }
    }
    if (isOpen) return true
  }
  return false
}

function classify (line: number[]) {
  if (hasFive(line)) return FIVE

  const winningPoints = countWinningPoints(line)
  if (winningPoints >= 2) return OPEN_FOUR
  if (winningPoints === 1) return FOUR

  if (!isAlive(line)) return NONE

  let best = ONE
  for (let i = 0; i < 9; i++) {
    if (line[i] !== 0) continue
    line[i] = 1

    const next = countWinningPoints(line)
    if (next >= 2) {
      line[i] = 0
      return OPEN_THREE
    }
    if (next === 1) {
      best = THREE
    } else if (best < OPEN_TWO) {
      for (let j = 0; j < 9; j++) {
        if (line[j] !== 0) continue
        line[j] = 1
        const afterNext = countWinningPoints(line)
        line[j] = 0
        if (afterNext >= 2) {
          best = OPEN_TWO
          break
        }
        if (afterNext === 1) best = Math.max(best, TWO)
      }
    }

    line[i] = 0
  }

  return best
}

const patternCache = new Int8Array(3 ** 8).fill(-1)

function getPattern (index: number) {
  const cached = patternCache[index]
  if (cached !== -1) return cached

  const line = [0, 0, 0, 0, 1, 0, 0, 0, 0]
  let rest = index
  for (const slot of lineSlots) {
    line[slot] = rest % 3
    rest = Math.floor(rest / 3)
  }

  const pattern = classify(line)
  patternCache[index] = pattern
  return pattern
}

const counts = new Int8Array(9)

/** Scores what placing `color` at (x, y) would achieve. */
function scorePoint (cells: Cells, x: number, y: number, color: Color) {
  counts.fill(0)

  for (const [dx, dy] of directions) {
    let index = 0
    let multiplier = 1
    for (const offset of neighbourOffsets) {
      const nx = x + dx * offset
      const ny = y + dy * offset
      let value = 2
      if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) {
        const cell = cells[nx * SIZE + ny]
        value = cell === EMPTY ? 0 : cell === color ? 1 : 2
      }
      index += value * multiplier
      multiplier *= 3
    }
    counts[getPattern(index)]++
  }

  if (counts[FIVE]) return 10_000_000
  if (counts[OPEN_FOUR] || counts[FOUR] >= 2) return 1_000_000
  if (counts[FOUR] && counts[OPEN_THREE]) return 900_000
  if (counts[OPEN_THREE] >= 2) return 100_000

  return (
    counts[FOUR] * 2_500 +
    counts[OPEN_THREE] * 2_000 +
    counts[THREE] * 500 +
    counts[OPEN_TWO] * 400 +
    counts[TWO] * 80 +
    counts[ONE] * 10
  )
}

interface Candidate {
  x: number
  y: number
  score: number
}

function getCandidates (cells: Cells, color: Color, defenseWeight: number) {
  const opponent: Color = color === BLACK ? WHITE : BLACK
  const isNear = new Uint8Array(SIZE * SIZE)
  let hasStone = false

  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      if (cells[x * SIZE + y] === EMPTY) continue
      hasStone = true
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) {
            isNear[nx * SIZE + ny] = 1
          }
        }
      }
    }
  }

  const center = (SIZE - 1) / 2
  if (!hasStone) return [{ x: center, y: center, score: 0 }]

  const candidates: Candidate[] = []
  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      const index = x * SIZE + y
      if (!isNear[index] || cells[index] !== EMPTY) continue

      const attack = scorePoint(cells, x, y, color)
      const defense = scorePoint(cells, x, y, opponent)
      // Slightly prefer the center to break ties sensibly.
      const centrality = center - Math.max(Math.abs(x - center), Math.abs(y - center))

      candidates.push({ x, y, score: attack + defense * defenseWeight + centrality })
    }
  }

  return candidates.sort((a, b) => b.score - a.score)
}

function pickWeighted<T> (items: T[], weights: number[], random: () => number) {
  const total = weights.slice(0, items.length).reduce((sum, w) => sum + w, 0)
  let target = random() * total
  for (let i = 0; i < items.length; i++) {
    target -= weights[i]
    if (target <= 0) return items[i]
  }
  return items[0]
}

/** Scores at or above this mean "win now" or "block a five". */
const criticalScore = 7_000_000

const fiveScore = 10_000_000
const winValue = 1_000_000_000

interface ScoredMove {
  x: number
  y: number
  /** What the side to move gains by playing here. */
  attack: number
  /** What the opponent would gain by playing here. */
  defense: number
}

function getScoredMoves (cells: Cells, color: Color) {
  const opponent: Color = color === BLACK ? WHITE : BLACK
  const isNear = new Uint8Array(SIZE * SIZE)

  for (let x = 0; x < SIZE; x++) {
    for (let y = 0; y < SIZE; y++) {
      if (cells[x * SIZE + y] === EMPTY) continue
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -2; dy <= 2; dy++) {
          const nx = x + dx
          const ny = y + dy
          if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE) {
            isNear[nx * SIZE + ny] = 1
          }
        }
      }
    }
  }

  const moves: ScoredMove[] = []
  for (let index = 0; index < SIZE * SIZE; index++) {
    if (!isNear[index] || cells[index] !== EMPTY) continue
    const x = Math.floor(index / SIZE)
    const y = index % SIZE
    moves.push({
      x,
      y,
      attack: scorePoint(cells, x, y, color),
      defense: scorePoint(cells, x, y, opponent),
    })
  }
  return moves
}

function sumTop (values: number[], count: number) {
  return values.sort((a, b) => b - a).slice(0, count).reduce((sum, v) => sum + v, 0)
}

/** Static evaluation from the perspective of the side to move. */
function evaluate (moves: ScoredMove[]) {
  if (!moves.length) return 0

  let fiveBlocks = 0
  let bestAttack = 0
  for (const { attack, defense } of moves) {
    if (attack > bestAttack) bestAttack = attack
    if (defense >= fiveScore) fiveBlocks++
  }

  if (bestAttack >= fiveScore) return winValue
  // The opponent threatens two different fives: one of them will land.
  if (fiveBlocks >= 2) return -winValue / 2
  // An unanswered open four (or double four) wins next turn.
  if (bestAttack >= 1_000_000 && fiveBlocks === 0) return winValue / 4

  return sumTop(moves.map(m => m.attack), 3) - sumTop(moves.map(m => m.defense), 3) * 0.9
}

/** Orders and prunes moves; forced replies are the only options considered. */
function getSearchMoves (moves: ScoredMove[], width: number) {
  const blocks = moves.filter(m => m.defense >= fiveScore || m.attack >= fiveScore)
  if (blocks.length) return blocks.sort((a, b) => b.attack - a.attack)

  return moves
    .map(m => ({ move: m, score: m.attack + m.defense * 0.8 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, width)
    .map(({ move }) => move)
}

interface SearchContext {
  cells: Int8Array
  deadline: number
  isTimeUp: boolean
}

function negamax (
  context: SearchContext,
  color: Color,
  depth: number,
  alpha: number,
  beta: number,
  ply: number
): number {
  const { cells } = context
  const moves = getScoredMoves(cells, color)
  if (!moves.length) return 0

  const immediateWin = moves.find(m => m.attack >= fiveScore)
  if (immediateWin) return winValue - ply

  if (depth === 0) return evaluate(moves)

  if (performance.now() > context.deadline) {
    context.isTimeUp = true
    return evaluate(moves)
  }

  const opponent: Color = color === BLACK ? WHITE : BLACK
  let best = -Infinity
  for (const move of getSearchMoves(moves, depth >= 3 ? 10 : 8)) {
    const index = move.x * SIZE + move.y
    cells[index] = color
    const value = -negamax(context, opponent, depth - 1, -beta, -alpha, ply + 1)
    cells[index] = EMPTY

    if (value > best) best = value
    if (value > alpha) alpha = value
    if (alpha >= beta) break
  }
  return best
}

/** Iterative-deepening alpha-beta search within a time budget. */
function searchMove (source: Cells, color: Color, random: () => number, timeLimitMs: number) {
  const cells = Int8Array.from(source)
  const rootMoves = getScoredMoves(cells, color)
  if (!rootMoves.length) {
    const center = (SIZE - 1) / 2
    return cells[center * SIZE + center] === EMPTY ? { x: center, y: center } : null
  }

  const immediateWin = rootMoves.find(m => m.attack >= fiveScore)
  if (immediateWin) return immediateWin

  const opponent: Color = color === BLACK ? WHITE : BLACK
  const context: SearchContext = {
    cells,
    deadline: performance.now() + timeLimitMs,
    isTimeUp: false,
  }

  let candidates = getSearchMoves(rootMoves, 12)
  let bestMove = candidates[0]

  for (let depth = 2; depth <= 8; depth += 2) {
    let alpha = -Infinity
    let depthBest: ScoredMove | null = null
    const values = new Map<ScoredMove, number>()

    for (const move of candidates) {
      const index = move.x * SIZE + move.y
      cells[index] = color
      const value = -negamax(context, opponent, depth - 1, -Infinity, -alpha, 1)
      cells[index] = EMPTY
      if (context.isTimeUp) break

      values.set(move, value)
      // Break near-ties randomly so games vary.
      if (!depthBest || value > alpha || (value === alpha && random() < 0.3)) {
        alpha = value
        depthBest = move
      }
    }

    if (context.isTimeUp) break
    if (depthBest) bestMove = depthBest
    if (alpha >= winValue / 4 || alpha <= -winValue / 4) break

    // Search the most promising moves first at the next depth.
    candidates = [...candidates].sort((a, b) => (values.get(b) ?? -Infinity) - (values.get(a) ?? -Infinity))
  }

  return bestMove
}

export function findMove (
  cells: Cells,
  color: Color,
  difficulty: Difficulty,
  random: () => number = Math.random,
  timeLimitMs = 1200
): Position | null {
  if (difficulty === 'hard') {
    const move = searchMove(cells, color, random, timeLimitMs)
    return move && { x: move.x, y: move.y }
  }

  if (difficulty === 'easy') {
    // Sometimes overlooks the opponent's threats, and plays loosely.
    const defenseWeight = random() < 0.35 ? 0.1 : 0.8
    const candidates = getCandidates(cells, color, defenseWeight)
    if (!candidates.length) return null
    if (candidates[0].score >= criticalScore) return candidates[0]

    return pickWeighted(candidates.slice(0, 3), [60, 25, 15], random)
  }

  const candidates = getCandidates(cells, color, 0.8)
  if (!candidates.length) return null

  // Pick randomly among near-equal best moves so games vary.
  const best = candidates[0].score
  const top = candidates.filter(({ score }) => score >= best * 0.99)
  return top[Math.floor(random() * top.length)]
}
