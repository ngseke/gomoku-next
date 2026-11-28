import { useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPlay } from '@fortawesome/free-solid-svg-icons'
import { Button } from '../Button'
import { SegmentedControl } from '../SegmentedControl'
import { cn } from '@/modules/cn'
import { type Difficulty, type SoloSettings } from '@/types/Solo'
import { type Piece } from '@/types/Piece'

function Field ({ label, children }: { label: ReactNode, children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
        {label}
      </span>
      {children}
    </div>
  )
}

function PieceDot ({ piece }: { piece: Piece }) {
  return (
    <span
      className={cn('inline-block size-3 rounded-full border', {
        'border-neutral-700 bg-gradient-to-tr from-black to-[#434343] dark:border-neutral-500': piece === 'black',
        'border-neutral-300 bg-gradient-to-tr from-[#cfd4d7] to-[#fdfbfb]': piece === 'white',
      })}
    />
  )
}

export function SoloSetupOverlay ({ settings, onStart }: {
  settings: SoloSettings
  onStart: (settings: SoloSettings) => void
}) {
  const t = useTranslations()

  const [difficulty, setDifficulty] = useState<Difficulty>(settings.difficulty)
  const [playerPiece, setPlayerPiece] = useState<Piece>(settings.playerPiece)

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
      <div className="flex w-full max-w-xs animate-[result-actions_.3s_normal_forwards] flex-col gap-5 rounded-2xl border border-neutral-200 bg-[#fdfbfb]/90 p-6 opacity-0 shadow-xl backdrop-blur-sm dark:border-neutral-800 dark:bg-[#020404]/90">
        <h2 className="text-center text-xl font-bold">
          {t('solo.title')}
        </h2>

        <Field label={t('solo.difficulty.label')}>
          <SegmentedControl
            aria-label={t('solo.difficulty.label')}
            options={[
              { value: 'easy', label: t('solo.difficulty.easy') },
              { value: 'normal', label: t('solo.difficulty.normal') },
              { value: 'hard', label: t('solo.difficulty.hard') },
            ]}
            value={difficulty}
            onChange={setDifficulty}
          />
        </Field>

        <Field label={t('solo.firstMove.label')}>
          <SegmentedControl
            aria-label={t('solo.firstMove.label')}
            options={[
              {
                value: 'black',
                label: <><PieceDot piece="black" />{t('solo.firstMove.me')}</>,
              },
              {
                value: 'white',
                label: <><PieceDot piece="black" />{t('solo.firstMove.computer')}</>,
              },
            ]}
            value={playerPiece}
            onChange={setPlayerPiece}
          />
        </Field>

        <Button
          block
          icon={<FontAwesomeIcon icon={faPlay} />}
          onClick={() => { onStart({ difficulty, playerPiece }) }}
        >
          {t('solo.start')}
        </Button>
      </div>
    </div>
  )
}
