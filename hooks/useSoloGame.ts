import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useLocalStorage } from 'usehooks-ts'
import { nanoid } from 'nanoid'
import { generateBoardGrid } from '@/modules/generateBoard'
import { getNextAvailablePiece, judgeCanPlace, judgeResult } from '@/modules/boardGrid'
import { useComputerMove } from './useComputerMove'
import { type Position } from '@/types/Position'
import { type Piece } from '@/types/Piece'
import { type SoloMatch, type SoloSettings } from '@/types/Solo'

const storageKey = 'gomoku-next:solo'
const storageVersion = 1
/** Minimum time the computer "thinks", so its moves don't feel instant. */
const minThinkingMs = 450

interface SoloState {
  version: typeof storageVersion
  /** The last settings chosen in the setup panel. */
  settings: SoloSettings
  /** `null` means the setup panel is shown. */
  match: SoloMatch | null
}

const initialState: SoloState = {
  version: storageVersion,
  settings: { difficulty: 'normal', playerPiece: 'black' },
  match: null,
}

function deserialize (value: string): SoloState {
  try {
    const parsed = JSON.parse(value) as SoloState
    if (parsed?.version !== storageVersion || !parsed.settings) return initialState
    return parsed
  } catch {
    return initialState
  }
}

function getOpponentPiece (piece: Piece): Piece {
  return piece === 'black' ? 'white' : 'black'
}

async function delay (ms: number) {
  await new Promise(resolve => setTimeout(resolve, ms))
}

export function useSoloGame () {
  const [state, setState] = useLocalStorage<SoloState>(storageKey, initialState, {
    initializeWithValue: false,
    deserializer: deserialize,
  })

  const { settings, match } = state
  const records = useMemo(() => match?.records ?? [], [match?.records])

  const boardGrid = generateBoardGrid(records)
  const result = judgeResult(boardGrid)
  const winningLine = result?.type === 'win' ? result : null
  const nextAvailablePiece = match ? getNextAvailablePiece(boardGrid, 'black') : null
  const highlight = records.at(-1) ?? null

  const playerPiece = match?.playerPiece ?? null
  const computerPiece = playerPiece ? getOpponentPiece(playerPiece) : null
  const isPlayerTurn = Boolean(playerPiece) && nextAvailablePiece === playerPiece
  const isComputerThinking = Boolean(computerPiece) && nextAvailablePiece === computerPiece

  /** Places a piece if it's still that piece's turn in the same match. */
  const placePiece = useCallback((matchId: string, position: Position, piece: Piece) => {
    setState((prev) => {
      const prevMatch = prev.match
      if (prevMatch?.id !== matchId) return prev

      const grid = generateBoardGrid(prevMatch.records)
      if (!judgeCanPlace(grid, position)) return prev
      if (getNextAvailablePiece(grid, 'black') !== piece) return prev

      return {
        ...prev,
        match: {
          ...prevMatch,
          records: [
            ...prevMatch.records,
            { ...position, piece, createdAt: Date.now(), id: nanoid() },
          ],
        },
      }
    })
  }, [setState])

  function place (position: Position) {
    if (!match || !isPlayerTurn) return
    placePiece(match.id, position, match.playerPiece)
  }

  const { computeMove } = useComputerMove()

  const recordsRef = useRef(records)
  recordsRef.current = records

  const matchId = match?.id
  const difficulty = match?.difficulty
  const moveCount = records.length
  useEffect(() => {
    if (!matchId || !difficulty || !computerPiece || !isComputerThinking) return

    let isCancelled = false
    void (async () => {
      const [position] = await Promise.all([
        computeMove(recordsRef.current, computerPiece, difficulty),
        delay(minThinkingMs),
      ])
      if (isCancelled || !position) return
      placePiece(matchId, position, computerPiece)
    })()

    return () => { isCancelled = true }
  }, [computeMove, computerPiece, difficulty, isComputerThinking, matchId, moveCount, placePiece])

  /** Starts a new match with the given settings, remembering them. */
  function start (nextSettings: SoloSettings) {
    setState(prev => ({
      ...prev,
      settings: nextSettings,
      match: { ...nextSettings, id: nanoid(), records: [] },
    }))
  }

  /** Plays again with the same difficulty, swapping who moves first. */
  function newRound () {
    setState((prev) => {
      if (!prev.match) return prev
      const { difficulty, playerPiece } = prev.match
      return {
        ...prev,
        match: {
          difficulty,
          playerPiece: getOpponentPiece(playerPiece),
          id: nanoid(),
          records: [],
        },
      }
    })
  }

  /** Abandons the current match and goes back to the setup panel. */
  function openSetup () {
    setState(prev => ({ ...prev, match: null }))
  }

  return {
    settings,
    match,
    records,
    boardGrid,
    result,
    winningLine,
    highlight,
    nextAvailablePiece,
    playerPiece,
    computerPiece,
    isPlayerTurn,
    isComputerThinking,
    place,
    start,
    newRound,
    openSetup,
  }
}
