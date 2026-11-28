import { useCallback, useEffect, useRef } from 'react'
import { type AiRequest, type AiResponse } from '@/modules/ai/ai.worker'
import { BLACK, EMPTY, SIZE, WHITE, findMove } from '@/modules/ai/engine'
import { type BoardRecord } from '@/types/BoardRecord'
import { type Difficulty } from '@/types/Solo'
import { type Piece } from '@/types/Piece'
import { type Position } from '@/types/Position'

function toCells (records: BoardRecord[]) {
  const cells: number[] = Array.from({ length: SIZE * SIZE }, () => EMPTY)
  records.forEach(({ x, y, piece }) => {
    cells[x * SIZE + y] = piece === 'black' ? BLACK : WHITE
  })
  return cells
}

/** Computes the computer's next move inside a Web Worker. */
export function useComputerMove () {
  const workerRef = useRef<Worker | null>(null)
  const requestIdRef = useRef(0)
  const resolversRef = useRef(new Map<number, (position: Position | null) => void>())

  useEffect(() => {
    const resolvers = resolversRef.current
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
      resolvers.forEach(resolve => { resolve(null) })
      resolvers.clear()
    }
  }, [])

  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current
    if (typeof Worker === 'undefined') return null

    const worker = new Worker(new URL('../modules/ai/ai.worker.ts', import.meta.url))
    worker.addEventListener('message', (event: MessageEvent<AiResponse>) => {
      const { id, position } = event.data
      resolversRef.current.get(id)?.(position)
      resolversRef.current.delete(id)
    })
    workerRef.current = worker
    return worker
  }, [])

  const computeMove = useCallback(async (
    records: BoardRecord[],
    piece: Piece,
    difficulty: Difficulty
  ) => {
    const cells = toCells(records)
    const color = piece === 'black' ? BLACK : WHITE
    const worker = getWorker()

    if (!worker) return findMove(cells, color, difficulty)

    const id = ++requestIdRef.current
    return await new Promise<Position | null>((resolve) => {
      resolversRef.current.set(id, resolve)
      const request: AiRequest = { id, cells, color, difficulty }
      worker.postMessage(request)
    })
  }, [getWorker])

  return { computeMove }
}
