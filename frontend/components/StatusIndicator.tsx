interface StatusIndicatorProps {
  status: 'healthy' | 'unhealthy' | 'starting' | 'unknown'
  label: string
}

export default function StatusIndicator({ status, label }: StatusIndicatorProps) {
  const statusConfig = {
    healthy: { color: 'bg-google-greenDark', textColor: 'text-google-green' },
    unhealthy: { color: 'bg-google-redDark', textColor: 'text-google-red' },
    starting: { color: 'bg-google-yellow', textColor: 'text-google-yellow' },
    unknown: { color: 'bg-dark-textDim', textColor: 'text-dark-textDim' },
  }

  const config = statusConfig[status] || statusConfig.unknown

  return (
    <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-dark-surface border border-dark-border">
      <div className="status-dot" style={{
        backgroundColor: status === 'healthy' ? '#34a853' :
                        status === 'unhealthy' ? '#ea4335' :
                        status === 'starting' ? '#fbbc04' : '#5f6368'
      }} />
      <span className="text-xs text-dark-textMuted font-medium">{label}</span>
    </div>
  )
}
