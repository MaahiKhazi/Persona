/**
 * Interaction Tracker Utility
 * Auto-detects device type, time of day, and day of week for interaction tracking
 */

import api from './api'

export interface InteractionData {
  persona_id: number
  interaction_type: string
  content_id?: string
  content_topic?: string
  channel?: string
  sentiment?: string
  region?: string
  state?: string
  city?: string
  age_group?: string
  gender?: string
  device_type?: string
  purchase_tier?: string
  time_of_day?: string
  day_of_week?: string
}

/**
 * Detect device type from user agent
 */
export function detectDeviceType(): string {
  if (typeof navigator === 'undefined') return 'Unknown'

  const ua = navigator.userAgent
  if (/mobile/i.test(ua)) return 'Mobile'
  if (/tablet|ipad/i.test(ua)) return 'Tablet'
  return 'Desktop'
}

/**
 * Get time of day based on current hour
 */
export function getTimeOfDay(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Morning'
  if (hour < 17) return 'Afternoon'
  if (hour < 21) return 'Evening'
  return 'Night'
}

/**
 * Get day of week
 */
export function getDayOfWeek(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' })
}

/**
 * Track an interaction with auto-detected metadata
 */
export async function trackInteraction(
  persona_id: number,
  interaction_type: string,
  content_id?: string,
  additionalData?: Partial<InteractionData>
): Promise<any> {
  try {
    // Auto-detect device, time, and day
    const defaults = {
      device_type: detectDeviceType(),
      time_of_day: getTimeOfDay(),
      day_of_week: getDayOfWeek(),
      channel: 'web'
    }

    // Combine with user-provided data
    const interactionData: InteractionData = {
      persona_id,
      interaction_type,
      content_id,
      ...defaults,
      ...additionalData
    }

    return await api.addInteraction(interactionData)
  } catch (error) {
    console.error('Failed to track interaction:', error)
    // Don't throw - tracking failures shouldn't break the app
    return null
  }
}
