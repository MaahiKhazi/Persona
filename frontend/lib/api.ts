import axios from 'axios'
import type { PersonaDemographicInsight } from '@/types'

// Get API URL - handle Docker internal hostnames for browser access
const getApiUrl = () => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

  // Client-side: replace Docker internal hostnames with localhost
  if (typeof window !== 'undefined') {
    return envUrl
      .replace(/http:\/\/backend:/, 'http://localhost:')
      .replace(/http:\/\/qdrant:/, 'http://localhost:')
  }

  return envUrl
}

const apiClient = axios.create({
  headers: {
    'Content-Type': 'application/json',
  },
})

// Use interceptor to dynamically set baseURL on each request
apiClient.interceptors.request.use((config) => {
  config.baseURL = `${getApiUrl()}/api/v1`
  return config
})

// ============ Brand Persona Types ============

export interface BrandPersona {
  persona_id: string
  persona_name: string
  description: string
  brand_voice: string
  target_audience: string
  visual_style: string
  color_palette: string[]
  keywords: string[]
  content_count: number
  // Branding assets
  logo_url?: string
  banner_url?: string
  taglines: string[]
}

export interface CreateBrandPersonaRequest {
  name: string
  description: string
  brand_voice: string
  target_audience: string
  visual_style?: string
  color_palette?: string[]
  keywords?: string[]
  example_content?: string
  // Branding assets
  logo_base64?: string
  banner_base64?: string
  taglines?: string[]
}

export interface BrandContentRequest {
  persona_id: string
  content_type: string
  topic?: string
  additional_context?: string
  include_image: boolean
}

export interface BrandContentResponse {
  content_id: string
  persona_id: string
  persona_name: string
  text_content: string
  image_url?: string
  image_source?: string
  content_type: string
  topic?: string
  style_examples_used: number
  is_first_content: boolean
  is_saved: boolean
}

export interface FinalizeContentRequest {
  persona_id: string
  text_content: string
  image_base64?: string
  content_type: string
  topic?: string
}

export interface FinalizeContentResponse {
  success: boolean
  content_id: string
  message: string
}

export interface BrandStatus {
  status: string
  brand_personas: number
  stored_content: number
}

export interface PersonaContentHistory {
  persona_id: string
  persona_name: string
  content_history: Array<{
    content_id: string
    content_text: string
    content_type: string
    topic?: string
  }>
  total_content: number
}

// ============ Legacy Types ============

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

export interface CreatePersonaRequest {
  external_user_id: string
  preferences?: Record<string, any>
  // Brand identity fields
  description?: string
  brand_voice?: string
  target_audience?: string
  visual_style?: string
  color_palette?: string[]
  keywords?: string[]
  // Branding assets
  logo_base64?: string
  banner_base64?: string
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

// ============ Regional Insights Types ============

export interface RegionalProductInsight {
  product_category: string
  product_name: string
  total_sales: number
  total_revenue: number
  popularity_rank: number
  growth_trend: string
  target_demographic: Record<string, any>
}

export interface RegionalAdRecommendation {
  ad_type: string
  target_audience: string
  recommended_products: string[]
  suggested_timing: string
  budget_allocation: string
  creative_suggestions: string[]
  expected_performance: string
}

export interface RegionalInsightResponse {
  region_name: string
  states_covered: string[]
  top_products: RegionalProductInsight[]
  customer_profile: Record<string, any>
  seasonal_opportunities: string[]
  ad_recommendations: RegionalAdRecommendation[]
  market_summary: string
  actionable_insights: string[]
  generated_at: string
}

export interface AllRegionsOverview {
  regions: Array<{
    region_name: string
    states: string[]
    total_sales: number
    top_category: string
  }>
  total_sales: number
  top_performing_region: string
  growth_opportunities: string[]
  cross_region_insights: string[]
}

export const api = {
  // ============ Brand Persona API ============

  async getBrandPersonas(): Promise<BrandPersona[]> {
    try {
      const response = await apiClient.get('/brand/personas')
      return response.data?.personas || []
    } catch (error: any) {
      if (error.response?.status === 404 || error.code === 'ECONNREFUSED') {
        return []
      }
      throw error
    }
  },

  async createBrandPersona(data: CreateBrandPersonaRequest): Promise<BrandPersona> {
    const response = await apiClient.post('/brand/personas', data)
    return response.data
  },

  async getBrandPersona(personaId: string): Promise<BrandPersona> {
    const response = await apiClient.get(`/brand/personas/${personaId}`)
    return response.data
  },

  async getPersonaHistory(personaId: string): Promise<PersonaContentHistory> {
    const response = await apiClient.get(`/brand/personas/${personaId}/history`)
    return response.data
  },

  async generateBrandContent(data: BrandContentRequest): Promise<BrandContentResponse> {
    const response = await apiClient.post('/brand/generate', data)
    return response.data
  },

  async finalizeBrandContent(data: FinalizeContentRequest): Promise<FinalizeContentResponse> {
    const response = await apiClient.post('/brand/finalize', data)
    return response.data
  },

  async getBrandStatus(): Promise<BrandStatus> {
    const response = await apiClient.get('/brand/status')
    return response.data
  },

  // ============ Legacy Personas API ============

  async getPersonas(): Promise<Persona[]> {
    try {
      const response = await apiClient.get('/personas')
      return response.data || []
    } catch (error: any) {
      if (error.response?.status === 404 || error.code === 'ECONNREFUSED') {
        return []
      }
      throw error
    }
  },

  async createPersona(data: CreatePersonaRequest): Promise<Persona> {
    const response = await apiClient.post('/personas', data)
    return response.data
  },

  async getPersona(personaId: number): Promise<Persona> {
    const response = await apiClient.get(`/personas/${personaId}`)
    return response.data
  },

  async deletePersona(personaId: number): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete(`/personas/${personaId}`)
    return response.data
  },

  async getPersonaInsights(personaId: number): Promise<PersonaInsight> {
    try {
      const response = await apiClient.get(`/personas/${personaId}/insights`)
      return response.data
    } catch (error: any) {
      if (error.response?.status === 404) {
        return {
          likes: [],
          dislikes: [],
          preferred_tone: 'professional',
          preferred_format: 'standard',
          preferred_channels: [],
          recommendations: ['Start collecting interaction data for this persona']
        }
      }
      throw error
    }
  },

  async addInteraction(data: {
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
  }): Promise<any> {
    const response = await apiClient.post(`/personas/${data.persona_id}/interactions`, data)
    return response.data
  },

  async getPersonaDemographicInsights(personaId: number): Promise<PersonaDemographicInsight> {
    try {
      const response = await apiClient.get(`/personas/${personaId}/demographic-insights`)
      return response.data
    } catch (error: any) {
      // Return empty insights if not found
      return {
        persona_id: personaId,
        total_interactions: 0,
        regional_breakdown: {},
        age_breakdown: {},
        gender_breakdown: {},
        device_breakdown: {},
        time_breakdown: {},
        recommendations: ['Start collecting interaction data']
      }
    }
  },

  // ============ Content API ============

  async generateContent(data: {
    persona_id: number
    content_type: string
    topic?: string
    channel?: string
    include_image: boolean
    image_source?: 'ai' | 'freepik'  // Image generation source
    product_images?: string[]  // Base64 encoded product images
  }): Promise<GeneratedContent> {
    const response = await apiClient.post('/content/generate', data)
    return response.data
  },

  async getContentHistory(personaId?: number): Promise<GeneratedContent[]> {
    const params = personaId ? { persona_id: personaId } : {}
    const response = await apiClient.get('/content/history', { params })
    return response.data
  },

  // ============ Insights API ============

  async generateInsight(data: {
    insight_type: string
    persona_id?: number
    scope: string
  }): Promise<Insight> {
    const response = await apiClient.post('/insights/generate', data)
    return response.data
  },

  async getInsights(insightType?: string): Promise<Insight[]> {
    try {
      const params = insightType ? { insight_type: insightType } : {}
      const response = await apiClient.get('/insights', { params })
      return response.data || []
    } catch (error: any) {
      if (error.response?.status === 404 || error.code === 'ECONNREFUSED') {
        return []
      }
      throw error
    }
  },

  // ============ Regional Insights API ============

  async getRegionalOverview(): Promise<AllRegionsOverview> {
    const response = await apiClient.get('/insights/regional/overview')
    return response.data
  },

  async getRegionalInsight(regionName: string, includeAds: boolean = true): Promise<RegionalInsightResponse> {
    const response = await apiClient.get(`/insights/regional/${regionName}`, {
      params: { include_ads: includeAds }
    })
    return response.data
  },

  async generateRegionalInsight(data: {
    region_name?: string
    state?: string
    product_category?: string
    include_ad_recommendations?: boolean
  }): Promise<RegionalInsightResponse> {
    const response = await apiClient.post('/insights/regional/generate', data)
    return response.data
  },

  async getAvailableRegions(): Promise<{
    regions: string[]
    region_states: Record<string, string[]>
  }> {
    const response = await apiClient.get('/insights/regional/regions/list')
    return response.data
  },

  async uploadRegionalCSV(file: File): Promise<{ success: boolean; message: string; row_count?: number }> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await apiClient.post('/insights/regional/upload-csv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
  },

  async getCSVTemplate(): Promise<string> {
    const response = await apiClient.get('/insights/regional/csv-template')
    return response.data
  },

  async downloadRegionalData(): Promise<string> {
    const response = await apiClient.get('/insights/regional/download-data')
    return response.data
  },
}
