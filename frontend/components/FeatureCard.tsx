import { ReactNode } from 'react'

interface FeatureCardProps {
  icon: ReactNode
  title: string
  description: string
  onClick?: () => void
  isActive?: boolean
}

export default function FeatureCard({ icon, title, description, onClick, isActive }: FeatureCardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        card card-hover cursor-pointer group relative overflow-hidden
        ${isActive ? 'border-cyan-500/50 bg-cyan-500/5 shadow-lg shadow-cyan-500/10' : ''}
      `}
    >
      {/* Gradient overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 via-blue-500/0 to-purple-500/0 group-hover:from-cyan-500/5 group-hover:via-blue-500/5 group-hover:to-purple-500/5 transition-all duration-300" />

      <div className="relative z-10">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0 p-3 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-lg border border-cyan-500/20 group-hover:border-cyan-500/40 transition-all">
            <div className="text-cyan-400">{icon}</div>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-dark-text mb-1 group-hover:text-cyan-400 transition-colors">
              {title}
            </h3>
            <p className="text-sm text-dark-textMuted leading-relaxed">
              {description}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

