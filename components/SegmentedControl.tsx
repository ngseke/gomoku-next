import { cn } from '@/modules/cn'
import { type ReactNode } from 'react'

export interface SegmentedControlOption<T extends string> {
  value: T
  label: ReactNode
}

export function SegmentedControl<T extends string> ({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: {
  options: Array<SegmentedControlOption<T>>
  value: T
  onChange: (value: T) => void
  'aria-label'?: string
}) {
  return (
    <div
      aria-label={ariaLabel}
      className="flex space-x-1 rounded-xl bg-neutral-200 p-1 dark:bg-neutral-800"
      role="radiogroup"
    >
      {options.map((option) => {
        const isSelected = option.value === value

        return (
          <button
            key={option.value}
            aria-checked={isSelected}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-lg py-1.5 text-sm font-medium transition-colors',
              'ring-neutral-300 ring-offset-2 ring-offset-transparent focus:outline-none focus-visible:ring-2 dark:ring-neutral-700',
              isSelected
                ? 'bg-neutral-100 shadow-sm dark:bg-neutral-900'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100'
            )}
            role="radio"
            type="button"
            onClick={() => { onChange(option.value) }}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
