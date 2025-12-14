import { useEffect, useState } from 'react'
import StatusIndicator from './StatusIndicator'

export default function ServiceStatus() {
  const [backendStatus, setBackendStatus] = useState<'healthy' | 'unhealthy' | 'starting' | 'unknown'>('unknown')
  const [qdrantStatus, setQdrantStatus] = useState<'healthy' | 'unhealthy' | 'starting' | 'unknown'>('unknown')

  useEffect(() => {
    // Get API URL - in browser, always use localhost:8000 (exposed port)
    const getApiUrl = () => {
      if (typeof window === 'undefined') {
        return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      }
      const envUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      return envUrl.replace(/http:\/\/backend:/, 'http://localhost:').replace(/http:\/\/qdrant:/, 'http://localhost:')
    }

    // Single health check function that gets both backend and qdrant status
    const checkHealth = async () => {
      try {
        const apiUrl = getApiUrl()
        const response = await fetch(`${apiUrl}/health`, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-cache',
          credentials: 'omit'
        })

        if (response.ok) {
          const data = await response.json()
          setBackendStatus('healthy')

          // Get Qdrant status from backend's health response
          if (data.qdrant) {
            setQdrantStatus(data.qdrant === 'healthy' ? 'healthy' : 'unhealthy')
          } else {
            setQdrantStatus('healthy')
          }
        } else {
          setBackendStatus('unhealthy')
          setQdrantStatus('unknown')
        }
      } catch (error) {
        setBackendStatus('unhealthy')
        setQdrantStatus('unknown')
      }
    }

    // Initial check with delay to allow services to start
    const initialDelay = setTimeout(() => {
      setBackendStatus('starting')
      setQdrantStatus('starting')
      checkHealth()
    }, 1000)

    // Periodic checks - single request every 30 seconds
    const interval = setInterval(checkHealth, 30000)

    return () => {
      clearTimeout(initialDelay)
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="flex items-center space-x-4 text-xs">
      <StatusIndicator status={backendStatus} label="API" />
      <StatusIndicator status={qdrantStatus} label="Qdrant" />
    </div>
  )
}

