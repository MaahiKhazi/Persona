export interface Persona {
  id: number
  external_user_id: string
  preferences: Record<string, any>
  created_at: string
  updated_at?: string
  // Brand identity fields
  description?: string
  brand_voice?: string
  target_audience?: string
  visual_style?: string
  color_palette?: string[]
  keywords?: string[]
  // Branding assets
  logo_url?: string
  banner_url?: string
  taglines?: string[]
}

export interface PersonaInsight {
  likes: string[]
  dislikes: string[]
  preferred_tone: string
  preferred_format: string
  preferred_channels: string[]
  optimal_timing?: string
  recommendations: string[]
}

export interface PersonaDemographicInsight {
  persona_id: number
  total_interactions: number
  regional_breakdown: Record<string, { count: number; positive: number; negative: number }>
  age_breakdown: Record<string, number>
  gender_breakdown: Record<string, number>
  device_breakdown: Record<string, number>
  time_breakdown: Record<string, number>
  state_breakdown?: Record<string, number>
  city_breakdown?: Record<string, number>
  top_region?: string
  top_age_group?: string
  top_device?: string
  top_time?: string
  top_state?: string
  top_city?: string
  recommendations: string[]
  error?: string
}

export interface GeneratedContent {
  id: number
  persona_id: number
  content_type: string
  text_content: string
  image_url?: string
  image_source?: string
  channel?: string
  metadata: Record<string, any>
  created_at: string
}

export interface Insight {
  id: number
  insight_type: string
  title: string
  description: string
  recommendations: string[]
  metadata: Record<string, any>
  created_at: string
}

