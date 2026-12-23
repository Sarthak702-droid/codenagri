import type { PointerEvent, ReactNode } from 'react'

interface SpotlightCardProps {
  children: ReactNode
  className?: string
  as?: 'div' | 'section'
  'aria-label'?: string
}

export function SpotlightCard({
  children,
  className = '',
  as = 'section',
  'aria-label': ariaLabel,
}: SpotlightCardProps) {
  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    e.currentTarget.style.setProperty('--mx', `${x}px`)
    e.currentTarget.style.setProperty('--my', `${y}px`)
  }

  const Tag = as

  return (
    <Tag
      aria-label={ariaLabel}
      onPointerMove={handlePointerMove}
      className={`glass-panel spotlight-card ${className}`}
    >
      {children}
    </Tag>
  )
}
