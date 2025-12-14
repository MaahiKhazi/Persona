import { ReactNode, useState } from 'react'

interface TooltipProps {
  content: string
  children: ReactNode
  position?: 'top' | 'bottom' | 'left' | 'right'
}

export default function Tooltip({ content, children, position = 'top' }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  }

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div className={`tooltip opacity-100 ${positionClasses[position]}`}>
          {content}
          {/* Arrow */}
          <div className={`absolute ${
            position === 'top' ? 'top-full left-1/2 -translate-x-1/2' :
            position === 'bottom' ? 'bottom-full left-1/2 -translate-x-1/2' :
            position === 'left' ? 'left-full top-1/2 -translate-y-1/2' :
            'right-full top-1/2 -translate-y-1/2'
          }`} style={{
            borderWidth: '4px',
            borderStyle: 'solid',
            ...(position === 'top' ? {
              borderColor: 'rgb(26, 26, 36) transparent transparent transparent',
            } : position === 'bottom' ? {
              borderColor: 'transparent transparent rgb(26, 26, 36) transparent',
            } : position === 'left' ? {
              borderColor: 'transparent transparent transparent rgb(26, 26, 36)',
            } : {
              borderColor: 'transparent rgb(26, 26, 36) transparent transparent',
            })
          }} />
        </div>
      )}
    </div>
  )
}

