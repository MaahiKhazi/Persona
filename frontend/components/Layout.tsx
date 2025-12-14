import { ReactNode } from 'react'

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-dark-bg">
      {/* Checkerboard background pattern like Google AI Studio */}
      <div className="fixed inset-0 -z-10 checkerboard-bg opacity-60" />

      {/* Subtle gradient overlay */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(138, 180, 248, 0.03) 0%, transparent 50%)'
        }}
      />

      <div className="relative z-10">
        {children}
      </div>
    </div>
  )
}
