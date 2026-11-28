import { useTranslations } from 'next-intl'
import { GamePlayerPillWrapper } from '../GamePlayerPillWrapper'
import { PlayerPill } from '../PlayerPill'
import { type BoardResult } from '@/types/BoardResult'
import { type Nullish } from '@/types/Nullish'
import { type Piece } from '@/types/Piece'

const pieces: Piece[] = ['black', 'white']

export interface SoloPlayer {
  name: string
  emoji: string
  label: string
}

export function SoloPlayers ({ players, nextAvailablePiece, result }: {
  /** `null` while the setup panel is shown. */
  players: Nullish<Record<Piece, SoloPlayer>>
  nextAvailablePiece?: Nullish<Piece>
  result?: Nullish<BoardResult>
}) {
  const t = useTranslations()

  return (
    <div className="-mx-2 flex">
      {pieces.map((piece) => {
        const player = players?.[piece]

        return (
          <div key={piece} className="max-w-[50%] flex-none px-2">
            <GamePlayerPillWrapper
              isWinner={result?.type === 'win' && result.piece === piece}
              label={player?.label ?? <span className="invisible">{t('player.label.you')}</span>}
            >
              {player
                ? <PlayerPill
                    active={piece === nextAvailablePiece}
                    color={piece}
                    emoji={player.emoji}
                    name={player.name}
                  />
                : <PlayerPill ghost />}
            </GamePlayerPillWrapper>
          </div>
        )
      })}
    </div>
  )
}
