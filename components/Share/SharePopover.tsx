import { Popover } from '@headlessui/react'
import { Fragment, type ReactElement } from 'react'
import { ShareBody } from './ShareBody'
import { useTranslations } from 'next-intl'

export function SharePopover ({ url, activator }: {
  url?: string
  activator: ReactElement
}) {
  const t = useTranslations()

  return (
    <Popover className="relative">
      <Popover.Button as={Fragment}>
        {activator}
      </Popover.Button>

      <Popover.Panel
        anchor={{ to: 'bottom end', gap: 8 }}
        className="z-10 rounded-2xl border border-neutral-200 bg-[#fdfbfb] p-5 text-left shadow-xl dark:border-neutral-800 dark:bg-[#020404]"
      >
        <h2 className="mb-3 flex text-lg font-bold">
          {t('share.title')}
        </h2>

        <ShareBody url={url} />
      </Popover.Panel>
    </Popover>
  )
}
