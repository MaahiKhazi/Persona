import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { api, BrandPersona, BrandContentResponse, CreateBrandPersonaRequest, Persona, GeneratedContent, FinalizeContentRequest } from '@/lib/api'

// Union type for generated content display
type DisplayContent = {
  text_content: string
  image_url?: string
  image_source?: string
  content_type: string
  topic?: string
  persona_name: string
  style_examples_used?: number
  is_first_content?: boolean
  is_individual?: boolean
}

export default function ContentGenerator() {
  const queryClient = useQueryClient()

  // Persona Mode State
  const [personaMode, setPersonaMode] = useState<'brand' | 'individual'>('brand')

  // UI State
  const [showCreatePersona, setShowCreatePersona] = useState(false)
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('')
  const [selectedIndividualPersonaId, setSelectedIndividualPersonaId] = useState<number | null>(null)
  const [contentType, setContentType] = useState<string>('social')
  const [topic, setTopic] = useState<string>('')
  const [additionalContext, setAdditionalContext] = useState<string>('')
  const [includeImage, setIncludeImage] = useState<boolean>(true)
  const [generatedContent, setGeneratedContent] = useState<DisplayContent | null>(null)

  // Edit & Comments State
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState('')
  const [isFinalized, setIsFinalized] = useState(false)
  const [comments, setComments] = useState<Array<{ text: string; type: 'user' | 'ai'; timestamp: Date }>>([])
  const [newComment, setNewComment] = useState('')
  const [regenerateImageOnComment, setRegenerateImageOnComment] = useState(true)

  // New Persona Form State
  const [newPersona, setNewPersona] = useState<CreateBrandPersonaRequest>({
    name: '',
    description: '',
    brand_voice: '',
    target_audience: '',
    visual_style: 'modern',
    color_palette: [],
    keywords: [],
    example_content: '',
    // Branding assets
    logo_base64: '',
    banner_base64: '',
    taglines: []
  })

  // Fetch brand personas
  const { data: personas, isLoading: personasLoading } = useQuery<BrandPersona[]>(
    'brandPersonas',
    () => api.getBrandPersonas(),
    { retry: 1, refetchOnWindowFocus: false }
  )

  // Fetch individual personas
  const { data: individualPersonas, isLoading: individualPersonasLoading } = useQuery<Persona[]>(
    'individualPersonas',
    () => api.getPersonas(),
    { retry: 1, refetchOnWindowFocus: false }
  )

  // Create persona mutation
  const createPersonaMutation = useMutation(
    (data: CreateBrandPersonaRequest) => api.createBrandPersona(data),
    {
      onSuccess: (data) => {
        queryClient.invalidateQueries('brandPersonas')
        setSelectedPersonaId(data.persona_id)
        setShowCreatePersona(false)
        setNewPersona({
          name: '',
          description: '',
          brand_voice: '',
          target_audience: '',
          visual_style: 'modern',
          color_palette: [],
          keywords: [],
          example_content: '',
          // Reset branding assets
          logo_base64: '',
          banner_base64: '',
          taglines: []
        })
      }
    }
  )

  // Generate brand content mutation
  const generateMutation = useMutation(
    () => api.generateBrandContent({
      persona_id: selectedPersonaId,
      content_type: contentType,
      topic: topic || undefined,
      additional_context: additionalContext || undefined,
      include_image: includeImage
    }),
    {
      onSuccess: (data) => {
        setGeneratedContent({
          text_content: data.text_content,
          image_url: data.image_url,
          image_source: data.image_source,
          content_type: data.content_type,
          topic: data.topic,
          persona_name: data.persona_name,
          style_examples_used: data.style_examples_used,
          is_first_content: data.is_first_content,
          is_individual: false
        })
        setEditedContent(data.text_content)
        setIsEditing(false)
        setIsFinalized(false)
        setComments([])
        setNewComment('')
        queryClient.invalidateQueries('brandPersonas')
      }
    }
  )

  // Generate content for individual persona mutation
  const generateIndividualMutation = useMutation(
    () => api.generateContent({
      persona_id: selectedIndividualPersonaId!,
      content_type: contentType,
      topic: topic || undefined,
      include_image: includeImage
    }),
    {
      onSuccess: (data) => {
        const persona = individualPersonas?.find((p: Persona) => p.id === selectedIndividualPersonaId)
        setGeneratedContent({
          text_content: data.text_content,
          image_url: data.image_url,
          image_source: data.image_source,
          content_type: data.content_type,
          topic: topic || undefined,
          persona_name: persona?.external_user_id || `Persona ${selectedIndividualPersonaId}`,
          is_individual: true
        })
        setEditedContent(data.text_content)
        setIsEditing(false)
        setIsFinalized(false)
        setComments([])
        setNewComment('')
      }
    }
  )

  // Refine mutation - regenerate with feedback from comment
  const refineMutation = useMutation(
    (feedback: string) => {
      if (personaMode === 'individual' && selectedIndividualPersonaId) {
        return api.generateContent({
          persona_id: selectedIndividualPersonaId,
          content_type: contentType,
          topic: `${topic || 'content'}. REFINEMENT REQUEST: ${feedback}. Previous content to improve: "${editedContent.substring(0, 500)}"`,
          include_image: regenerateImageOnComment // Use the toggle in comments section
        })
      } else {
        return api.generateBrandContent({
          persona_id: selectedPersonaId,
          content_type: contentType,
          topic: `${topic || 'content'}. REFINEMENT REQUEST: ${feedback}. Previous content to improve: "${editedContent.substring(0, 500)}"`,
          include_image: regenerateImageOnComment // Use the toggle in comments section
        })
      }
    },
    {
      onSuccess: (data) => {
        setComments((prev: Array<{ text: string; type: 'user' | 'ai'; timestamp: Date }>) => [...prev, {
          text: `Updated content${data.image_url ? ' and image' : ''} based on your feedback`,
          type: 'ai' as const,
          timestamp: new Date()
        }])
        setGeneratedContent((prev: DisplayContent | null) => prev ? {
          ...prev,
          text_content: data.text_content,
          image_url: data.image_url || prev.image_url, // Update image if new one generated
          image_source: data.image_source || prev.image_source
        } : null)
        setEditedContent(data.text_content)
      }
    }
  )

  // Finalize mutation - save content to style memory
  const finalizeMutation = useMutation(
    () => {
      // Extract base64 from data URL if image exists
      let imageBase64: string | undefined
      if (generatedContent?.image_url?.startsWith('data:')) {
        const base64Part = generatedContent.image_url.split(',')[1]
        if (base64Part) {
          imageBase64 = base64Part
        }
      }

      return api.finalizeBrandContent({
        persona_id: selectedPersonaId,
        text_content: generatedContent?.text_content || editedContent,
        image_base64: imageBase64,
        content_type: contentType,
        topic: topic || undefined
      })
    },
    {
      onSuccess: (data: { success: boolean; content_id: string; message: string }) => {
        console.log('[FINALIZE] Content saved to style memory:', data.message)
        // Refresh personas to update content count
        queryClient.invalidateQueries('brandPersonas')
      }
    }
  )

  // Handle adding a comment and requesting update
  const handleAddComment = () => {
    if (!newComment.trim()) return

    setComments((prev: Array<{ text: string; type: 'user' | 'ai'; timestamp: Date }>) => [...prev, {
      text: newComment,
      type: 'user' as const,
      timestamp: new Date()
    }])

    refineMutation.mutate(newComment)
    setNewComment('')
  }

  const handleStartEditing = () => {
    setIsEditing(true)
    setEditedContent(generatedContent?.text_content || '')
  }

  const handleSaveEdit = () => {
    if (generatedContent) {
      setGeneratedContent({
        ...generatedContent,
        text_content: editedContent
      })
    }
    setIsEditing(false)
  }

  const handleFinalize = () => {
    // Only finalize for brand personas (they have style memory)
    if (personaMode === 'brand' && selectedPersonaId) {
      finalizeMutation.mutate()
    }
    setIsFinalized(true)
    navigator.clipboard.writeText(generatedContent?.text_content || editedContent)
  }

  const selectedPersona = personas?.find(p => p.persona_id === selectedPersonaId)
  const selectedIndividualPersona = individualPersonas?.find((p: Persona) => p.id === selectedIndividualPersonaId)

  const handleCreatePersona = () => {
    if (!newPersona.name || !newPersona.description || !newPersona.brand_voice || !newPersona.target_audience) {
      return
    }
    createPersonaMutation.mutate(newPersona)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="card">
        <h2 className="text-xl font-medium text-dark-text mb-2">
          Content Generator
        </h2>
        <p className="text-dark-textMuted text-sm leading-relaxed">
          Generate personalized content using brand personas or individual user personas.
        </p>

        {/* Persona Mode Toggle */}
        <div className="flex mt-4 p-1 bg-dark-surfaceHover rounded-lg w-fit">
          <button
            onClick={() => {
              setPersonaMode('brand')
              setSelectedIndividualPersonaId(null)
              setGeneratedContent(null)
            }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              personaMode === 'brand'
                ? 'bg-dark-surface text-dark-text shadow-sm'
                : 'text-dark-textMuted hover:text-dark-text'
            }`}
          >
            Brand Personas
          </button>
          <button
            onClick={() => {
              setPersonaMode('individual')
              setSelectedPersonaId('')
              setGeneratedContent(null)
            }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
              personaMode === 'individual'
                ? 'bg-dark-surface text-dark-text shadow-sm'
                : 'text-dark-textMuted hover:text-dark-text'
            }`}
          >
            Individual Personas
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-4">
          {/* Persona Selection or Creation */}
          {personaMode === 'brand' && !showCreatePersona ? (
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-dark-text">
                  Select Brand Persona
                </label>
                <button
                  onClick={() => setShowCreatePersona(true)}
                  className="text-sm text-google-blue hover:text-google-blueHover"
                >
                  + Create New Persona
                </button>
              </div>

              {personasLoading ? (
                <div className="input-field flex items-center space-x-2 text-dark-textMuted">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-google-blue border-t-transparent"></div>
                  <span>Loading personas...</span>
                </div>
              ) : personas && personas.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {personas.map((persona) => (
                    <button
                      key={persona.persona_id}
                      onClick={() => setSelectedPersonaId(persona.persona_id)}
                      className={`p-4 rounded-lg border text-left transition-all ${
                        selectedPersonaId === persona.persona_id
                          ? 'border-google-blue bg-google-blue/10'
                          : 'border-dark-border bg-dark-surface hover:border-dark-borderHover'
                      }`}
                    >
                      <div className="font-medium text-dark-text">{persona.persona_name}</div>
                      <div className="text-xs text-dark-textMuted mt-1 line-clamp-2">
                        {persona.description}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-dark-textDim">
                          {persona.brand_voice}
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-dark-surfaceHover rounded-full">
                          {persona.content_count} posts
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-dark-textMuted">
                  <p className="mb-4">No brand personas yet</p>
                  <button
                    onClick={() => setShowCreatePersona(true)}
                    className="btn-primary"
                  >
                    Create Your First Persona
                  </button>
                </div>
              )}
            </div>
          ) : personaMode === 'individual' ? (
            /* Individual Personas Selection */
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-dark-text">
                  Select Individual Persona
                </label>
                <span className="text-xs text-dark-textMuted">
                  Create personas in the Personas tab
                </span>
              </div>

              {individualPersonasLoading ? (
                <div className="input-field flex items-center space-x-2 text-dark-textMuted">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-google-blue border-t-transparent"></div>
                  <span>Loading personas...</span>
                </div>
              ) : individualPersonas && individualPersonas.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {individualPersonas.map((persona: Persona) => (
                    <button
                      key={persona.id}
                      onClick={() => setSelectedIndividualPersonaId(persona.id)}
                      className={`p-4 rounded-lg border text-left transition-all ${
                        selectedIndividualPersonaId === persona.id
                          ? 'border-google-blue bg-google-blue/10'
                          : 'border-dark-border bg-dark-surface hover:border-dark-borderHover'
                      }`}
                    >
                      <div className="font-medium text-dark-text">{persona.external_user_id}</div>
                      <div className="text-xs text-dark-textMuted mt-1">
                        ID: {persona.id}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-dark-textDim">
                          Individual Persona
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-google-green/20 text-google-green rounded-full">
                          Active
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-dark-textMuted">
                  <p className="mb-2">No individual personas yet</p>
                  <p className="text-xs">Create personas in the Personas tab to use them here</p>
                </div>
              )}
            </div>
          ) : (
            /* Create New Persona Form */
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-dark-text">Create Brand Persona</h3>
                <button
                  onClick={() => setShowCreatePersona(false)}
                  className="text-sm text-dark-textMuted hover:text-dark-text"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Brand Name *</label>
                  <input
                    type="text"
                    value={newPersona.name}
                    onChange={(e) => setNewPersona({ ...newPersona, name: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Myntra, Nike, Apple"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Description *</label>
                  <textarea
                    value={newPersona.description}
                    onChange={(e) => setNewPersona({ ...newPersona, description: e.target.value })}
                    className="input-field min-h-[80px] resize-none"
                    placeholder="Describe your brand identity and what makes it unique..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-dark-text mb-1">Brand Voice *</label>
                    <input
                      type="text"
                      value={newPersona.brand_voice}
                      onChange={(e) => setNewPersona({ ...newPersona, brand_voice: e.target.value })}
                      className="input-field"
                      placeholder="e.g., playful, professional, luxurious"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-dark-text mb-1">Visual Style</label>
                    <select
                      value={newPersona.visual_style}
                      onChange={(e) => setNewPersona({ ...newPersona, visual_style: e.target.value })}
                      className="input-field"
                    >
                      <option value="modern">Modern</option>
                      <option value="minimalist">Minimalist</option>
                      <option value="bold">Bold</option>
                      <option value="elegant">Elegant</option>
                      <option value="playful">Playful</option>
                      <option value="corporate">Corporate</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Target Audience *</label>
                  <input
                    type="text"
                    value={newPersona.target_audience}
                    onChange={(e) => setNewPersona({ ...newPersona, target_audience: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Young professionals aged 25-35 interested in fashion"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Keywords (comma-separated)</label>
                  <input
                    type="text"
                    value={newPersona.keywords?.join(', ')}
                    onChange={(e) => setNewPersona({
                      ...newPersona,
                      keywords: e.target.value.split(',').map(k => k.trim()).filter(k => k)
                    })}
                    className="input-field"
                    placeholder="e.g., fashion, trendy, lifestyle, affordable"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Example Content (optional)</label>
                  <textarea
                    value={newPersona.example_content}
                    onChange={(e) => setNewPersona({ ...newPersona, example_content: e.target.value })}
                    className="input-field min-h-[80px] resize-none"
                    placeholder="Paste an example post to establish the initial style..."
                  />
                  <p className="text-xs text-dark-textMuted mt-1">
                    This helps establish the initial style for future content
                  </p>
                </div>

                {/* Branding Assets Section */}
                <div className="border-t border-dark-border pt-4 mt-4">
                  <h4 className="text-sm font-medium text-dark-text mb-3 flex items-center">
                    <svg className="w-4 h-4 mr-2 text-google-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Branding Assets (optional)
                  </h4>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Logo Upload */}
                    <div>
                      <label className="block text-sm font-medium text-dark-text mb-1">Brand Logo</label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          id="logo-upload"
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              const reader = new FileReader()
                              reader.onloadend = () => {
                                const base64 = (reader.result as string).split(',')[1]
                                setNewPersona({ ...newPersona, logo_base64: base64 })
                              }
                              reader.readAsDataURL(file)
                            }
                          }}
                        />
                        <label
                          htmlFor="logo-upload"
                          className="flex items-center justify-center w-full h-24 border-2 border-dashed border-dark-border rounded-lg cursor-pointer hover:border-google-blue transition-colors"
                        >
                          {newPersona.logo_base64 ? (
                            <img
                              src={`data:image/png;base64,${newPersona.logo_base64}`}
                              alt="Logo preview"
                              className="h-20 w-auto object-contain"
                            />
                          ) : (
                            <div className="text-center">
                              <svg className="w-8 h-8 mx-auto text-dark-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                              <span className="text-xs text-dark-textMuted">Upload Logo</span>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>

                    {/* Banner Upload */}
                    <div>
                      <label className="block text-sm font-medium text-dark-text mb-1">Brand Banner</label>
                      <div className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          id="banner-upload"
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              const reader = new FileReader()
                              reader.onloadend = () => {
                                const base64 = (reader.result as string).split(',')[1]
                                setNewPersona({ ...newPersona, banner_base64: base64 })
                              }
                              reader.readAsDataURL(file)
                            }
                          }}
                        />
                        <label
                          htmlFor="banner-upload"
                          className="flex items-center justify-center w-full h-24 border-2 border-dashed border-dark-border rounded-lg cursor-pointer hover:border-google-blue transition-colors"
                        >
                          {newPersona.banner_base64 ? (
                            <img
                              src={`data:image/png;base64,${newPersona.banner_base64}`}
                              alt="Banner preview"
                              className="h-20 w-auto object-contain"
                            />
                          ) : (
                            <div className="text-center">
                              <svg className="w-8 h-8 mx-auto text-dark-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                              <span className="text-xs text-dark-textMuted">Upload Banner</span>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Taglines */}
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-dark-text mb-1">Brand Taglines (comma-separated)</label>
                    <input
                      type="text"
                      value={newPersona.taglines?.join(', ')}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPersona({
                        ...newPersona,
                        taglines: e.target.value.split(',').map((t: string) => t.trim()).filter((t: string) => t)
                      })}
                      className="input-field"
                      placeholder="e.g., Just Do It, Think Different, Fashion for All"
                    />
                    <p className="text-xs text-dark-textMuted mt-1">
                      Taglines will be used in content generation for brand consistency
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCreatePersona}
                  disabled={createPersonaMutation.isLoading || !newPersona.name || !newPersona.description || !newPersona.brand_voice || !newPersona.target_audience}
                  className="btn-primary w-full"
                >
                  {createPersonaMutation.isLoading ? 'Creating...' : 'Create Persona'}
                </button>
              </div>
            </div>
          )}

          {/* Content Generation Form (show when brand or individual persona is selected) */}
          {((personaMode === 'brand' && selectedPersona && !showCreatePersona) ||
            (personaMode === 'individual' && selectedIndividualPersona)) && (
            <div className="card space-y-4">
              <h3 className="text-sm font-medium text-dark-text">
                Generate Content for {personaMode === 'brand' ? selectedPersona?.persona_name : selectedIndividualPersona?.external_user_id}
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Content Type</label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value)}
                    className="input-field"
                  >
                    <option value="social">Social Media Post</option>
                    <option value="email">Email</option>
                    <option value="blog">Blog Post</option>
                    <option value="ad">Ad Copy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Topic (optional)</label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="input-field"
                    placeholder="e.g., Summer Sale, New Arrival"
                  />
                </div>
              </div>

              {personaMode === 'brand' && (
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Additional Context (optional)</label>
                  <textarea
                    value={additionalContext}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setAdditionalContext(e.target.value)}
                    className="input-field min-h-[60px] resize-none"
                    placeholder="Any specific requirements or context..."
                  />
                </div>
              )}

              <div className="flex items-center space-x-3 p-3 bg-dark-surfaceHover rounded-lg">
                <input
                  type="checkbox"
                  id="includeImage"
                  checked={includeImage}
                  onChange={(e) => setIncludeImage(e.target.checked)}
                  className="h-4 w-4 accent-google-blue"
                />
                <label htmlFor="includeImage" className="text-sm text-dark-text cursor-pointer">
                  Generate image with Nano Banana
                </label>
              </div>

              <button
                onClick={() => personaMode === 'brand' ? generateMutation.mutate() : generateIndividualMutation.mutate()}
                disabled={generateMutation.isLoading || generateIndividualMutation.isLoading}
                className="btn-primary w-full"
              >
                {(generateMutation.isLoading || generateIndividualMutation.isLoading) ? (
                  <span className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-dark-bg border-t-transparent"></div>
                    <span>Generating...</span>
                  </span>
                ) : (
                  'Generate Content'
                )}
              </button>
            </div>
          )}
        </div>

        {/* Side Panel */}
        <div className="space-y-4">
          {/* Selected Brand Persona Info */}
          {personaMode === 'brand' && selectedPersona && (
            <div className="card">
              <h3 className="text-sm font-medium text-dark-text mb-3">Selected Brand Persona</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-dark-textMuted">Name:</span>
                  <span className="text-dark-text ml-2">{selectedPersona.persona_name}</span>
                </div>
                <div>
                  <span className="text-dark-textMuted">Voice:</span>
                  <span className="text-dark-text ml-2">{selectedPersona.brand_voice}</span>
                </div>
                <div>
                  <span className="text-dark-textMuted">Style:</span>
                  <span className="text-dark-text ml-2">{selectedPersona.visual_style}</span>
                </div>
                <div>
                  <span className="text-dark-textMuted">Content created:</span>
                  <span className="text-google-green ml-2">{selectedPersona.content_count}</span>
                </div>
              </div>
              {selectedPersona.content_count > 0 && (
                <p className="text-xs text-dark-textMuted mt-3 pt-3 border-t border-dark-border">
                  Style will be learned from {selectedPersona.content_count} previous post{selectedPersona.content_count > 1 ? 's' : ''}
                </p>
              )}
            </div>
          )}

          {/* Selected Individual Persona Info */}
          {personaMode === 'individual' && selectedIndividualPersona && (
            <div className="card">
              <h3 className="text-sm font-medium text-dark-text mb-3">Selected Individual Persona</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-dark-textMuted">User:</span>
                  <span className="text-dark-text ml-2">{selectedIndividualPersona.external_user_id}</span>
                </div>
                <div>
                  <span className="text-dark-textMuted">ID:</span>
                  <span className="text-dark-text ml-2">{selectedIndividualPersona.id}</span>
                </div>
                <div>
                  <span className="text-dark-textMuted">Type:</span>
                  <span className="text-google-blue ml-2">Individual</span>
                </div>
              </div>
              <p className="text-xs text-dark-textMuted mt-3 pt-3 border-t border-dark-border">
                Content will be personalized based on this persona's insights and preferences
              </p>
            </div>
          )}

          {/* How It Works */}
          <div className="card">
            <h3 className="text-sm font-medium text-dark-text mb-3">How It Works</h3>
            <ul className="space-y-2 text-xs text-dark-textMuted">
              <li className="flex items-start space-x-2">
                <span className="text-google-blue font-medium">1.</span>
                <span>Create a brand persona with voice & style</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-google-blue font-medium">2.</span>
                <span>Generate content - system learns your style</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-google-blue font-medium">3.</span>
                <span>Future content matches established style</span>
              </li>
              <li className="flex items-start space-x-2">
                <span className="text-google-blue font-medium">4.</span>
                <span>Images generated with Nano Banana</span>
              </li>
            </ul>
          </div>

          {(generateMutation.isError || generateIndividualMutation.isError) && (
            <div className="card border-google-red/50 bg-google-red/5">
              <p className="text-sm font-medium text-google-red mb-1">Generation Failed</p>
              <p className="text-xs text-google-red/80">
                {(generateMutation.error as Error)?.message || (generateIndividualMutation.error as Error)?.message || 'Please try again'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Generated Content */}
      {generatedContent && (
        <div className="card animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-dark-text">
              Generated Content
            </h3>
            <div className="flex items-center space-x-2">
              {isFinalized && (
                <span className="text-xs px-2 py-1 bg-google-green/20 text-google-green rounded-full">
                  Finalized
                </span>
              )}
              {generatedContent.is_individual ? (
                <span className="text-xs px-2 py-1 bg-google-blue/20 text-google-blue rounded-full">
                  Personalized Content
                </span>
              ) : generatedContent.is_first_content ? (
                <span className="text-xs px-2 py-1 bg-google-green/20 text-google-green rounded-full">
                  First Post - Style Established
                </span>
              ) : (
                <span className="text-xs px-2 py-1 bg-google-blue/20 text-google-blue rounded-full">
                  Style matched from {generatedContent.style_examples_used} examples
                </span>
              )}
            </div>
          </div>

          {/* Persona Badge */}
          <div className="mb-4">
            <span className="text-xs px-3 py-1.5 bg-dark-surfaceHover rounded-full border border-dark-border">
              {generatedContent.persona_name} • {generatedContent.content_type}
              {generatedContent.topic && ` • ${generatedContent.topic}`}
            </span>
          </div>

          {/* Text Content - Editable or Display Mode */}
          {isEditing ? (
            <div className="space-y-3 mb-4">
              <textarea
                value={editedContent}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditedContent(e.target.value)}
                className="w-full p-4 bg-dark-surfaceHover rounded-lg border border-google-blue/50 text-dark-text min-h-[200px] focus:outline-none focus:border-google-blue resize-y text-sm"
                placeholder="Edit your content here..."
              />
              <div className="flex space-x-3">
                <button onClick={handleSaveEdit} className="btn-primary text-sm">
                  Save Changes
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false)
                    setEditedContent(generatedContent.text_content)
                  }}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-dark-surfaceHover rounded-lg border border-dark-border mb-4 relative group">
              <p className="text-dark-text whitespace-pre-wrap leading-relaxed text-sm">
                {generatedContent.text_content}
              </p>
              <button
                onClick={handleStartEditing}
                className="absolute top-2 right-2 p-2 rounded-lg bg-dark-surface/80 text-dark-textMuted hover:text-dark-text opacity-0 group-hover:opacity-100 transition-opacity"
                title="Edit content"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            </div>
          )}

          {/* Comments & Feedback Section */}
          {!isEditing && !isFinalized && (
            <div className="p-4 rounded-lg bg-gradient-to-r from-google-blue/5 to-cyan-500/5 border border-google-blue/10 mb-4">
              <div className="flex items-center space-x-2 mb-3">
                <svg className="w-5 h-5 text-google-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                <h4 className="font-medium text-dark-text text-sm">Comments & Revisions</h4>
              </div>

              {/* Comments History */}
              {comments.length > 0 && (
                <div className="mb-3 max-h-40 overflow-y-auto space-y-2">
                  {comments.map((comment, idx) => (
                    <div
                      key={idx}
                      className={`flex ${comment.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                          comment.type === 'user'
                            ? 'bg-google-blue text-white rounded-br-sm'
                            : 'bg-dark-surfaceHover text-dark-text rounded-bl-sm border border-dark-border'
                        }`}
                      >
                        <p>{comment.text}</p>
                        <p className={`text-xs mt-1 ${comment.type === 'user' ? 'text-white/60' : 'text-dark-textMuted'}`}>
                          {comment.type === 'user' ? 'You' : 'AI'} • {comment.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  {refineMutation.isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-dark-surfaceHover rounded-xl rounded-bl-sm border border-dark-border px-3 py-2">
                        <div className="flex items-center space-x-2">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                            <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                            <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                          </div>
                          <span className="text-xs text-dark-textMuted">AI is updating...</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Regenerate Image Toggle */}
              <label className="flex items-center space-x-2 mb-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regenerateImageOnComment}
                  onChange={(e) => setRegenerateImageOnComment(e.target.checked)}
                  className="h-4 w-4 accent-google-blue rounded"
                />
                <span className="text-sm text-dark-text">Regenerate image with feedback</span>
              </label>

              {/* Add Comment Input */}
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 input-field text-sm"
                  placeholder="Add feedback... (e.g., 'Make it shorter', 'Add discount')"
                  onKeyPress={(e) => e.key === 'Enter' && newComment && handleAddComment()}
                />
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || refineMutation.isLoading}
                  className="btn-primary text-sm px-4"
                >
                  {refineMutation.isLoading ? 'Updating...' : 'Send'}
                </button>
              </div>
            </div>
          )}

          {/* Generated Image */}
          {generatedContent.image_url && (
            <div className="rounded-lg overflow-hidden border border-dark-border mb-4">
              <img
                src={generatedContent.image_url}
                alt="Generated content"
                className="w-full h-auto"
              />
              {generatedContent.image_source && (
                <div className="p-2 bg-dark-surface text-xs text-dark-textMuted text-center">
                  Image: {generatedContent.image_source === 'generated' ? 'Nano Banana' : generatedContent.image_source}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-dark-border">
            <div className="flex space-x-2">
              {!isFinalized ? (
                <>
                  <button
                    onClick={handleFinalize}
                    disabled={finalizeMutation.isLoading}
                    className="btn-primary text-sm flex items-center space-x-2"
                  >
                    {finalizeMutation.isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent"></div>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>{personaMode === 'brand' ? 'Finalize & Save to Style Memory' : 'Finalize & Copy'}</span>
                    )}
                  </button>
                  <button
                    onClick={handleStartEditing}
                    className="btn-secondary text-sm"
                  >
                    Edit
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => navigator.clipboard.writeText(generatedContent.text_content)}
                    className="btn-primary text-sm"
                  >
                    Copy Again
                  </button>
                  <button
                    onClick={() => setIsFinalized(false)}
                    className="btn-secondary text-sm"
                  >
                    Continue Editing
                  </button>
                </>
              )}
            </div>
            <button
              onClick={() => personaMode === 'brand' ? generateMutation.mutate() : generateIndividualMutation.mutate()}
              disabled={generateMutation.isLoading || generateIndividualMutation.isLoading}
              className="btn-secondary text-sm"
            >
              Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
