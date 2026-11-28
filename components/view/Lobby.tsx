'use client'

import { type ComponentProps, type SyntheticEvent, useState, useEffect, useRef } from 'react'
import { cn } from '@/modules/cn'
import { NewRoomButton } from '../GradientButton/NewRoomButton'
import { JoinRoomButton } from '../GradientButton/JoinRoomButton'
import { VsComputerButton } from '../GradientButton/VsComputerButton'
import { useRouter } from '@/navigation'
import { LogoText } from '../LogoText'
import { PlayerPanel } from '../PlayerPanel'
import { Dialog } from '../Dialog'
import { Button } from '../Button'
import { Input } from '../Input'
import { useCreateOrJoinRoom } from '@/hooks/useCreateOrJoinRoom'
import { LoadingDialog } from '../LoadingDialog'
import { LogoIcon } from '../LogoIcon'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHashtag } from '@fortawesome/free-solid-svg-icons'
import { Footer } from '../Footer'
import { useTranslations } from 'next-intl'
import { ConnectedPlayerRecord } from '../PlayerRecord/ConnectedPlayerRecord'

function GroupLabel ({ className, ...restProps }: ComponentProps<'span'>) {
  return (
    <span
      className={cn('text-sm font-medium text-neutral-600 dark:text-neutral-400', className)}
      {...restProps}
    />
  )
}

export function Lobby () {
  const t = useTranslations()
  const router = useRouter()
  const {
    createRoom,
    joinRoom,
    isCreatingOrJoiningRoom,
  } = useCreateOrJoinRoom()

  const roomIdInputRef = useRef<HTMLInputElement | null>(null)
  const [roomId, setRoomId] = useState('')

  async function handleClickCreateRoom () {
    const room = await createRoom()
    if (!room) return

    await joinRoom(room.id)
  }

  const [isOpen, setIsOpen] = useState(false)

  function focusInput () {
    setTimeout(() => {
      roomIdInputRef.current?.focus()
    }, 0)
  }

  useEffect(function resetRoomIdAndFocus () {
    if (!isOpen) return

    setRoomId('')
    focusInput()
  }, [isOpen])

  function handleCloseDialog () {
    setIsOpen(false)
  }

  async function handleClickJoinRoom () {
    setIsOpen(true)
  }

  async function handleSubmitJoinRoom (event: SyntheticEvent) {
    event.preventDefault()

    try {
      if (!roomId) return
      await joinRoom(roomId.trim())
    } catch (err) {

    }
  }

  return (<>
    <div className="flex min-h-full flex-col">
      <div className="container flex h-full max-w-[1000px] flex-1 px-4 py-8 sm:items-center">
        <div className="flex w-full flex-col gap-6 sm:gap-8">
          <div className="flex items-center gap-3">
            <LogoIcon className="size-12 sm:size-16" />
            <div className="flex flex-wrap items-end gap-x-3">
              <LogoText className="text-3xl sm:text-5xl" />
              <span className="text-nowrap font-bold text-neutral-600 dark:text-neutral-400">
                {t('title')}
              </span>
            </div>
          </div>

          <div className="grid w-full grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[1fr_1fr_auto_1fr] sm:gap-y-2">
            <GroupLabel className="sm:col-span-2 sm:col-start-1 sm:row-start-1">
              {t('lobby.multiplayer')}
            </GroupLabel>
            <div className="sm:col-start-1 sm:row-start-2">
              <NewRoomButton
                disabled={isCreatingOrJoiningRoom}
                onClick={handleClickCreateRoom}
              />
            </div>
            <div className="sm:col-start-2 sm:row-start-2">
              <JoinRoomButton
                disabled={isCreatingOrJoiningRoom}
                onClick={handleClickJoinRoom}
              />
            </div>

            <hr className="my-1 border-t border-neutral-200 dark:border-neutral-800 sm:col-start-3 sm:row-start-2 sm:my-0 sm:h-full sm:border-l sm:border-t-0" />

            <GroupLabel className="sm:col-start-4 sm:row-start-1">
              {t('lobby.singlePlayer')}
            </GroupLabel>
            <div className="sm:col-start-4 sm:row-start-2">
              <VsComputerButton
                disabled={isCreatingOrJoiningRoom}
                onClick={() => { router.push('/solo') }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-[1fr_1fr_auto_1fr]">
            <ConnectedPlayerRecord className="sm:py-4" />
          </div>

          <div className="flex">
            <PlayerPanel />
          </div>
        </div>
      </div>

      <Footer />
    </div>

    <Dialog
      open={isOpen}
      title={t('room.joinRoomDialog.title')}
      onClose={handleCloseDialog}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmitJoinRoom}>
        <p className="text-sm opacity-60">
          {t('room.joinRoomDialog.content')}
        </p>
        <Input
          ref={roomIdInputRef}
          leftSection={<FontAwesomeIcon icon={faHashtag} />}
          value={roomId}
          onChange={event => { setRoomId(event.target.value) }}
        />
        <Button
          block
          disabled={!roomId}
          loading={isCreatingOrJoiningRoom}
          type="submit"
        >
          {t('action.joinRoom')}
        </Button>
      </form>
    </Dialog>

    <LoadingDialog
      open={isCreatingOrJoiningRoom && !isOpen}
      title={t('room.creatingRoomDialog.title')}
    />
  </>)
}
