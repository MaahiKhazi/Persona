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

