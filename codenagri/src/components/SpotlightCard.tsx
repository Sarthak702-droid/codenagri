import type { ReactNode } from 'react'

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
  const Tag = as

  return (
    <Tag
      aria-label={ariaLabel}
      className={`glass-panel spotlight-card ${className}`}
    >
      {children}
    </Tag>
  )
}
