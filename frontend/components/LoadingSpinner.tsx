import React from 'react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  text?: string
}

export default function LoadingSpinner({ size = 'md', text }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-3">
      <div 
        className={`${sizeClasses[size]} animate-spin rounded-full border-4`}
        style={{
          borderColor: '#8b5cf6',
          borderTopColor: 'transparent'
        }}
      ></div>
      {text && <p className="text-sm" style={{ color: '#a1a1aa' }}>{text}</p>}
    </div>
  )
}

