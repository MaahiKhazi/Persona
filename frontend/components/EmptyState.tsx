import { ReactNode } from 'react'

interface EmptyStateProps {
  icon: string
  title: string
  description: string
  action?: ReactNode
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="card text-center py-12">
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-dark-text mb-2">{title}</h3>
      <p className="text-dark-textMuted mb-6 max-w-md mx-auto">{description}</p>
      {action}
    </div>
  )
}

