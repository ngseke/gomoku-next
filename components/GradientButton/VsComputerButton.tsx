import { type ComponentProps } from 'react'
import { type BaseGradientButton } from './BaseGradientButton'
import { GradientButton } from './GradientButton'
import { useTranslations } from 'next-intl'

export function VsComputerButton (
  props: ComponentProps<typeof BaseGradientButton>
) {
  const t = useTranslations()

  return (
    <GradientButton
      colors={['#e0c3fc', '#8ec5fc']}
      colorsDark={['#c9a3f5', '#6fb1f7']}
      text={t('action.vsComputer')}
      {...props}
    />
  )
}
