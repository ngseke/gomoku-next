'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import useSound from 'use-sound'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircle, faCrown, faRobot, faRotateLeft, faStopwatch } from '@fortawesome/free-solid-svg-icons'
import { GomokuBoard } from '../GomokuBoard/GomokuBoard'
import { GameNavbar } from '../GameNavbar/GameNavbar'
import { ResultOverlay } from '../ResultOverlay'
import { BoardRecordBox } from '../BoardRecordBox'
import { Tag } from '../Tag'
import { IncrementalDots } from '../IncrementalDots'
import { Button } from '../Button'
import { Dialog } from '../Dialog'
import { SoloSetupOverlay } from '../Solo/SoloSetupOverlay'
import { SoloPlayers, type SoloPlayer } from '../Solo/SoloPlayers'
import { useSoloGame } from '@/hooks/useSoloGame'
import { usePreference } from '@/hooks/usePreference'
import { useAuthStore } from '@/hooks/useAuthStore'
import { useIsMounted } from '@/hooks/useIsMounted'
import { useInitializeUser } from '@/hooks/initialize/useInitializeUser'
import { useRouter } from '@/navigation'
import { type BoardRecord } from '@/types/BoardRecord'
import { type Piece } from '@/types/Piece'

const computerEmoji = '🤖'
const defaultPlayerEmoji = '🙂'

export function SoloGame () {
  const t = useTranslations()
  const router = useRouter()
  const { isMounted } = useIsMounted()

  useInitializeUser()
  const { player } = useAuthStore()

  const {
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
  } = useSoloGame()

  const { isShowLabels, toggleIsShowLabels, isShowEmojiPiece, toggleIsShowEmojiPiece } = usePreference()

  const [play] = useSound('/sounds/click.wav')
  const lastPiece = records.at(-1)?.piece
  const moveCount = records.length
  useEffect(() => {
    if (!moveCount || lastPiece !== computerPiece) return
    play()
  }, [computerPiece, lastPiece, moveCount, play])

  const players = (() => {
    if (!playerPiece || !computerPiece) return null

    const you: SoloPlayer = {
      name: player?.name ?? t('player.label.you'),
      emoji: player?.emoji ?? defaultPlayerEmoji,
      label: t('player.label.you'),
    }
    const computer: SoloPlayer = {
      name: t('solo.computer'),
      emoji: computerEmoji,
      label: t('player.label.opponent'),
    }
    return { [playerPiece]: you, [computerPiece]: computer } as Record<Piece, SoloPlayer>
  })()

  const emojiMap = players
    ? { black: players.black.emoji, white: players.white.emoji }
    : null

  const [emphasis, setEmphasis] = useState<BoardRecord | null>(null)
  const dimmedPositions = useMemo(() => {
    if (!emphasis) return null
    const index = records.findIndex(
      record => record.x === emphasis.x && record.y === emphasis.y
    )
    if (index === -1) return null
    return records.slice(index + 1)
  }, [emphasis, records])

  const [isRestartDialogOpen, setIsRestartDialogOpen] = useState(false)

  function handleClickRestart () {
    if (records.length && !result) {
      setIsRestartDialogOpen(true)
      return
    }
    openSetup()
  }

  function handleConfirmRestart () {
    setIsRestartDialogOpen(false)
    openSetup()
  }

  const statusTagProps = (() => {
    if (!match) return null
    if (result) return { icon: faCrown, text: t('game.status.gameOver') }
    if (isPlayerTurn) return { icon: faCircle, text: t('game.status.myTurn'), active: true }
    return {
      icon: faStopwatch,
      text: t('solo.status.thinking'),
      rightSection: <IncrementalDots className="w-6" />,
    }
  })()

  const isBoardDisabled = !isPlayerTurn || Boolean(result)

  return (<>
    <GameNavbar
      hideShare
      isBackIconButtonLoading={false}
      isShowEmojiPiece={isShowEmojiPiece}
      isShowLabels={isShowLabels}
      onClickBackIconButton={() => { router.push('/') }}
      onClickToggleIsShowEmojiPiece={toggleIsShowEmojiPiece}
      onClickToggleIsShowLabels={toggleIsShowLabels}
    />

    <div className="container flex min-h-screen max-w-[980px] items-center px-4 py-8 pt-20 sm:pt-24">
      <div className="flex size-full flex-col gap-8">
        <main className="-mx-4 flex h-full flex-1 flex-wrap gap-y-8 sm:flex-nowrap">
          <div className="flex w-full flex-col gap-2 px-4 sm:w-[55%]">
            <div className="flex min-h-[22px] gap-1.5">
              {match && (
                <Tag
                  icon={faRobot}
                  text={t(`solo.difficulty.${match.difficulty}`)}
                />
              )}
              {statusTagProps && <Tag {...statusTagProps} />}
            </div>

            <div className="relative aspect-square">
              <GomokuBoard
                boardGrid={boardGrid}
                dimmedPositions={dimmedPositions}
                disabled={isBoardDisabled}
                emojiMap={isShowEmojiPiece ? emojiMap : null}
                emphasis={emphasis}
                highlight={highlight}
                showLabels={isShowLabels}
                winningLine={winningLine}
                onPlace={place}
              />

              {isMounted && !match && (
                <SoloSetupOverlay settings={settings} onStart={start} />
              )}

              {match && (
                <ResultOverlay
                  key={match.id}
                  piece={playerPiece}
                  result={result}
                  onClickChangeSettings={openSetup}
                  onClickNewRound={newRound}
                />
              )}
            </div>
          </div>

          <div className="flex w-full flex-col gap-3 px-4 pt-4 sm:w-[45%]">
            <SoloPlayers
              nextAvailablePiece={isComputerThinking || isPlayerTurn ? nextAvailablePiece : null}
              players={players}
              result={result}
            />

            <div className="h-[350px] w-full max-w-full flex-none">
              <BoardRecordBox
                records={records}
                onHover={setEmphasis}
              />
            </div>

            <div className="flex justify-end">
              <Button
                disabled={!match}
                icon={<FontAwesomeIcon icon={faRotateLeft} />}
                onClick={handleClickRestart}
              >
                {t('solo.restart')}
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>

    <Dialog
      open={isRestartDialogOpen}
      title={t('solo.restartDialog.title')}
      onClose={() => { setIsRestartDialogOpen(false) }}
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm opacity-60">
          {t('solo.restartDialog.content')}
        </p>
        <div className="flex justify-end gap-2">
          <Button
            variant="subtle"
            onClick={() => { setIsRestartDialogOpen(false) }}
          >
            {t('action.cancel')}
          </Button>
          <Button
            icon={<FontAwesomeIcon icon={faRotateLeft} />}
            onClick={handleConfirmRestart}
          >
            {t('solo.restart')}
          </Button>
        </div>
      </div>
    </Dialog>
  </>)
}
