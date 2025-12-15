import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { api, CreatePersonaRequest } from '@/lib/api'
import { Persona, PersonaDemographicInsight } from '@/types'
import Tooltip from './Tooltip'
import EmptyState from './EmptyState'
import { trackInteraction } from '@/lib/interactionTracker'

type PersonaView = 'list' | 'detail'

// Initial state for new persona form
const initialNewPersona: CreatePersonaRequest = {
  external_user_id: '',
  description: '',
  brand_voice: 'professional',
  target_audience: '',
  visual_style: 'modern',
  color_palette: [],
  keywords: [],
  logo_base64: undefined,
  banner_base64: undefined,
  taglines: []
}

export default function PersonaList() {
  const queryClient = useQueryClient()
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null)
  const [currentView, setCurrentView] = useState<PersonaView>('list')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newPersona, setNewPersona] = useState<CreatePersonaRequest>(initialNewPersona)
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; persona: Persona | null }>({ show: false, persona: null })
  const [taglineInput, setTaglineInput] = useState('')

  const { data: personas, isLoading, error, isError, refetch } = useQuery<Persona[]>(
    'personas',
    () => api.getPersonas(),
    {
      retry: 2,
      retryDelay: 1000,
    }
  )

  const createPersonaMutation = useMutation(
    (data: CreatePersonaRequest) => api.createPersona(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('personas')
        setShowCreateModal(false)
        setNewPersona(initialNewPersona)
        setTaglineInput('')
        refetch()
      },
    }
  )

  const deletePersonaMutation = useMutation(
    (personaId: number) => api.deletePersona(personaId),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('personas')
        setDeleteConfirm({ show: false, persona: null })
        refetch()
      },
    }
  )

  const handleDeleteClick = (e: React.MouseEvent, persona: Persona) => {
    e.stopPropagation() // Prevent card click
    setDeleteConfirm({ show: true, persona })
  }

  const confirmDelete = () => {
    if (deleteConfirm.persona) {
      deletePersonaMutation.mutate(deleteConfirm.persona.id)
    }
  }

  const handleCreatePersona = () => {
    if (!newPersona.external_user_id.trim()) {
      return
    }
    createPersonaMutation.mutate(newPersona)
  }

  // Show persona detail view
  if (currentView === 'detail' && selectedPersona) {
    return (
      <PersonaDetailView
        persona={selectedPersona}
        onBack={() => {
          setCurrentView('list')
          setSelectedPersona(null)
        }}
      />
    )
  }

  // List view
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with description */}
      <div className="card">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-dark-text mb-2">
              Individual Personas
            </h2>
            <p className="text-dark-textMuted text-sm leading-relaxed">
              Create and manage customer personas. Each persona learns from interactions to build personalized profiles.
            </p>
          </div>
          <Tooltip content="Create a new persona profile">
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn-primary ml-4"
            >
              + Create Persona
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in overflow-y-auto">
          <div className="card max-w-2xl w-full animate-slide-up my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-dark-text">Create New Persona</h3>
              <button
                onClick={() => {
                  setShowCreateModal(false)
                  setNewPersona(initialNewPersona)
                  setTaglineInput('')
                }}
                className="text-dark-textMuted hover:text-dark-text"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              {/* Basic Info */}
              <div>
                <label className="block text-sm font-medium text-dark-text mb-1">Brand/Persona Name *</label>
                <input
                  type="text"
                  value={newPersona.external_user_id}
                  onChange={(e) => setNewPersona({ ...newPersona, external_user_id: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Nike, Myntra, TechStartup"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-text mb-1">Description</label>
                <textarea
                  value={newPersona.description}
                  onChange={(e) => setNewPersona({ ...newPersona, description: e.target.value })}
                  className="input-field min-h-[80px] resize-none"
                  placeholder="Describe your brand identity and what makes it unique..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-text mb-1">Brand Voice</label>
                  <select
                    value={newPersona.brand_voice}
                    onChange={(e) => setNewPersona({ ...newPersona, brand_voice: e.target.value })}
                    className="input-field"
                  >
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="playful">Playful</option>
                    <option value="luxurious">Luxurious</option>
                    <option value="friendly">Friendly</option>
                    <option value="authoritative">Authoritative</option>
                  </select>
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
                <label className="block text-sm font-medium text-dark-text mb-1">Target Audience</label>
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
                    keywords: e.target.value.split(',').map((k: string) => k.trim()).filter((k: string) => k)
                  })}
                  className="input-field"
                  placeholder="e.g., fashion, trendy, lifestyle, affordable"
                />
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
                        id="persona-logo-upload"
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
                        htmlFor="persona-logo-upload"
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
                        id="persona-banner-upload"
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
                        htmlFor="persona-banner-upload"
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
                    value={taglineInput}
                    onChange={(e) => setTaglineInput(e.target.value)}
                    onBlur={() => {
                      // Process taglines only when user leaves the field
                      const taglines = taglineInput
                        .split(',')
                        .map((t: string) => t.trim())
                        .filter((t: string) => t.length > 0)
                      setNewPersona({
                        ...newPersona,
                        taglines: taglines
                      })
                    }}
                    className="input-field"
                    placeholder="e.g., Just Do It, Think Different, Fashion for All"
                  />
                  <p className="text-xs text-dark-textMuted mt-1">
                    Taglines will be used in content generation for brand consistency
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4 border-t border-dark-border">
                <button
                  onClick={handleCreatePersona}
                  disabled={!newPersona.external_user_id.trim() || createPersonaMutation.isLoading}
                  className="btn-primary flex-1"
                >
                  {createPersonaMutation.isLoading ? 'Creating...' : 'Create Persona'}
                </button>
                <button
                  onClick={() => {
                    setShowCreateModal(false)
                    setNewPersona(initialNewPersona)
                    setTaglineInput('')
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && deleteConfirm.persona && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="card max-w-md w-full animate-slide-up">
            <div className="flex items-center space-x-4 mb-6">
              <div className="h-12 w-12 rounded-xl bg-red-500/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-dark-text">Delete Persona</h3>
                <p className="text-sm text-dark-textMuted">This action cannot be undone</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-dark-surfaceHover mb-6">
              <p className="text-dark-text">
                Are you sure you want to delete <span className="font-semibold text-google-blue">{deleteConfirm.persona.external_user_id}</span>?
              </p>
              <p className="text-sm text-dark-textMuted mt-2">
                All associated data including style memory and interaction history will be permanently removed.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={confirmDelete}
                disabled={deletePersonaMutation.isLoading}
                className="flex-1 px-4 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors flex items-center justify-center space-x-2"
              >
                {deletePersonaMutation.isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    <span>Delete Persona</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setDeleteConfirm({ show: false, persona: null })}
                className="btn-secondary px-6"
              >
                Cancel
              </button>
            </div>

            {deletePersonaMutation.isError && (
              <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                Failed to delete persona. Please try again.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Errors */}
      {isError && (
        <div className="card border-red-500/30 bg-red-500/5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-red-400">Unable to connect to API.</p>
            <button onClick={() => refetch()} className="btn-secondary text-sm px-3 py-1">Retry</button>
          </div>
        </div>
      )}

      {createPersonaMutation.isError && (
        <div className="card border-red-500/30 bg-red-500/5">
          <p className="text-sm text-red-400">
            Error: {(createPersonaMutation.error as any)?.message || 'Failed to create persona'}
          </p>
        </div>
      )}

      {/* Persona List */}
      {isLoading ? (
        <div className="card text-center py-16">
          <div className="flex flex-col items-center justify-center space-y-3">
            <div className="h-10 w-10 animate-spin rounded-full border-3 border-google-blue border-t-transparent"></div>
            <p className="text-sm text-dark-textMuted">Loading personas...</p>
          </div>
        </div>
      ) : personas && personas.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {personas.map((persona) => (
            <div
              key={persona.id}
              className="card cursor-pointer transition-all duration-300 hover:border-google-blue/50 hover:shadow-xl hover:shadow-google-blue/10 group relative overflow-hidden"
            >
              {/* Banner/Header gradient */}
              <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-br from-google-blue/20 via-purple-500/10 to-pink-500/10 -mx-6 -mt-6"></div>

              {/* Delete Button */}
              <button
                onClick={(e) => handleDeleteClick(e, persona)}
                className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-dark-surface/80 backdrop-blur-sm text-dark-textMuted hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all duration-200"
                title="Delete persona"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>

              <div
                onClick={() => {
                  setSelectedPersona(persona)
                  setCurrentView('detail')
                }}
                className="relative pt-4"
              >
                {/* Logo/Avatar */}
                <div className="flex items-start space-x-4 mb-4">
                  {persona.logo_url ? (
                    <img
                      src={persona.logo_url}
                      alt={`${persona.external_user_id} logo`}
                      className="h-16 w-16 rounded-xl object-contain bg-white/10 border border-dark-border shadow-lg"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-google-blue via-purple-500 to-pink-500 flex items-center justify-center text-2xl font-bold text-white shadow-lg ring-4 ring-dark-surface">
                      {persona.external_user_id.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 pt-1">
                    <h3 className="text-lg font-bold text-dark-text truncate group-hover:text-google-blue transition-colors">
                      {persona.external_user_id}
                    </h3>
                    {persona.brand_voice && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-google-blue/10 text-google-blue capitalize">
                        {persona.brand_voice}
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                {persona.description && (
                  <p className="text-sm text-dark-textMuted line-clamp-2 mb-4">
                    {persona.description}
                  </p>
                )}

                {/* Tags/Keywords */}
                {persona.keywords && persona.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {persona.keywords.slice(0, 3).map((keyword, idx) => (
                      <span key={idx} className="px-2 py-1 rounded-md bg-dark-surfaceHover text-xs text-dark-textMuted">
                        {keyword}
                      </span>
                    ))}
                    {persona.keywords.length > 3 && (
                      <span className="px-2 py-1 rounded-md bg-dark-surfaceHover text-xs text-dark-textMuted">
                        +{persona.keywords.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-dark-border/50">
                  <div className="flex items-center space-x-2 text-xs text-dark-textMuted">
                    {persona.visual_style && (
                      <span className="flex items-center space-x-1">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="capitalize">{persona.visual_style}</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center text-google-blue group-hover:translate-x-1 transition-transform">
                    <span className="text-xs font-medium mr-1">View</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="👤"
          title="No Personas Yet"
          description="Create your first persona to start building customer profiles with AI-powered insights."
          action={
            <button onClick={() => setShowCreateModal(true)} className="btn-primary">
              Create Your First Persona
            </button>
          }
        />
      )}
    </div>
  )
}

// Full-screen Persona Detail View
function PersonaDetailView({ persona, onBack }: { persona: Persona; onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<'content' | 'insights'>('content')

  return (
    <div className="animate-fade-in">
      {/* Top Navigation Bar */}
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-dark-textMuted hover:text-dark-text transition-colors group"
        >
          <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>Back to Personas</span>
        </button>

        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-google-blue to-cyan-500 flex items-center justify-center text-lg font-bold text-white">
            {persona.external_user_id.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold text-dark-text">{persona.external_user_id}</h1>
            <p className="text-xs text-dark-textMuted">Persona ID: {persona.id}</p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 p-1 bg-dark-surface rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('content')}
          className={`px-6 py-3 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'content'
              ? 'bg-google-blue text-white shadow-lg'
              : 'text-dark-textMuted hover:text-dark-text hover:bg-dark-surfaceHover'
          }`}
        >
          AI Content Generation
        </button>
        <button
          onClick={() => setActiveTab('insights')}
          className={`px-6 py-3 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'insights'
              ? 'bg-google-green text-white shadow-lg'
              : 'text-dark-textMuted hover:text-dark-text hover:bg-dark-surfaceHover'
          }`}
        >
          Persona Insights
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'content' ? (
        <ContentGenerationPanel persona={persona} />
      ) : (
        <InsightsPanel persona={persona} />
      )}
    </div>
  )
}

// Content Generation Panel - Full Width Professional Layout
function ContentGenerationPanel({ persona }: { persona: Persona }) {
  const [contentType, setContentType] = useState('social')
  const [topic, setTopic] = useState('')
  const [additionalContext, setAdditionalContext] = useState('')
  const [includeImage, setIncludeImage] = useState(true)
  const [imageSource, setImageSource] = useState<'ai' | 'freepik'>('ai')
  const [generatedContent, setGeneratedContent] = useState<{
    text_content: string
    image_url?: string
    image_source?: string
  } | null>(null)

  // Product images for reference
  const [productImages, setProductImages] = useState<Array<{ id: string; base64: string; name: string }>>([])

  // Edit & Refine states
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState('')
  const [isFinalized, setIsFinalized] = useState(false)
  const [comments, setComments] = useState<Array<{ text: string; type: 'user' | 'ai'; timestamp: Date }>>([])
  const [newComment, setNewComment] = useState('')
  const [regenerateImageOnComment, setRegenerateImageOnComment] = useState(true)

  // Demographic insights for regional optimization
  const [demographicInsights, setDemographicInsights] = useState<PersonaDemographicInsight | null>(null)

  // Fetch demographic insights on mount
  useEffect(() => {
    async function fetchDemographicInsights() {
      try {
        const insights = await api.getPersonaDemographicInsights(persona.id)
        setDemographicInsights(insights)
      } catch (error) {
        console.error('Failed to fetch demographic insights:', error)
      }
    }
    fetchDemographicInsights()
  }, [persona.id])

  // Handle product image upload
  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    Array.from(files).forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1]
        setProductImages(prev => [...prev, {
          id: Math.random().toString(36).substr(2, 9),
          base64,
          name: file.name
        }])
      }
      reader.readAsDataURL(file)
    })
    // Reset input
    e.target.value = ''
  }

  const removeProductImage = (id: string) => {
    setProductImages(prev => prev.filter(img => img.id !== id))
  }

  const generateMutation = useMutation(
    () => api.generateContent({
      persona_id: persona.id,
      content_type: contentType,
      topic: topic || undefined,
      include_image: includeImage,
      image_source: imageSource,
      product_images: productImages.map(img => img.base64)
    }),
    {
      onSuccess: async (data) => {
        setGeneratedContent({
          text_content: data.text_content,
          image_url: data.image_url,
          image_source: data.image_source
        })
        setEditedContent(data.text_content)
        setIsEditing(false)
        setIsFinalized(false)
        setComments([]) // Clear comments for fresh content
        setNewComment('')

        // Track content view interaction with sample demographic data
        const sampleRegions = ['North', 'South', 'East', 'West', 'Central']
        const sampleAgeGroups = ['18-24', '25-34', '35-44', '45+']
        const sampleGenders = ['Male', 'Female', 'Other']
        const sampleStates = ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Gujarat']
        const sampleCities = ['Mumbai', 'Bangalore', 'Chennai', 'Delhi', 'Ahmedabad']

        await trackInteraction(
          persona.id,
          'view',
          data.content_id,
          {
            content_topic: topic || 'general',
            sentiment: 'neutral',
            // Add sample demographic data (randomly selected for demo purposes)
            region: sampleRegions[Math.floor(Math.random() * sampleRegions.length)],
            age_group: sampleAgeGroups[Math.floor(Math.random() * sampleAgeGroups.length)],
            gender: sampleGenders[Math.floor(Math.random() * sampleGenders.length)],
            state: sampleStates[Math.floor(Math.random() * sampleStates.length)],
            city: sampleCities[Math.floor(Math.random() * sampleCities.length)],
            purchase_tier: 'New'
          }
        )
      }
    }
  )

  // Refine mutation - regenerate with feedback from comment
  const refineMutation = useMutation(
    (feedback: string) => api.generateContent({
      persona_id: persona.id,
      content_type: contentType,
      topic: `${topic || 'content'}. REFINEMENT REQUEST: ${feedback}. Previous content to improve: "${editedContent.substring(0, 500)}"`,
      include_image: regenerateImageOnComment // Use the toggle in comments section
    }),
    {
      onSuccess: (data) => {
        // Add AI response to comments
        setComments(prev => [...prev, {
          text: `Updated content${data.image_url ? ' and image' : ''} based on your feedback`,
          type: 'ai',
          timestamp: new Date()
        }])
        setGeneratedContent(prev => prev ? {
          ...prev,
          text_content: data.text_content,
          image_url: data.image_url || prev.image_url, // Update image if new one generated
          image_source: data.image_source || prev.image_source
        } : null)
        setEditedContent(data.text_content)
      }
    }
  )

  // Handle adding a comment and requesting update
  const handleAddComment = () => {
    if (!newComment.trim()) return

    // Add user comment to history
    setComments(prev => [...prev, {
      text: newComment,
      type: 'user',
      timestamp: new Date()
    }])

    // Trigger AI refinement with the comment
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

  const handleFinalize = async () => {
    setIsFinalized(true)
    // Copy to clipboard
    navigator.clipboard.writeText(generatedContent?.text_content || editedContent)

    // Track positive interaction (user finalized content) with sample demographic data
    const sampleRegions = ['North', 'South', 'East', 'West', 'Central']
    const sampleAgeGroups = ['18-24', '25-34', '35-44', '45+']
    const sampleGenders = ['Male', 'Female', 'Other']
    const sampleStates = ['Maharashtra', 'Karnataka', 'Tamil Nadu', 'Delhi', 'Gujarat']
    const sampleCities = ['Mumbai', 'Bangalore', 'Chennai', 'Delhi', 'Ahmedabad']

    await trackInteraction(
      persona.id,
      'finalize',
      undefined,
      {
        content_topic: topic || 'general',
        sentiment: 'positive',
        // Add sample demographic data (randomly selected for demo purposes)
        region: sampleRegions[Math.floor(Math.random() * sampleRegions.length)],
        age_group: sampleAgeGroups[Math.floor(Math.random() * sampleAgeGroups.length)],
        gender: sampleGenders[Math.floor(Math.random() * sampleGenders.length)],
        state: sampleStates[Math.floor(Math.random() * sampleStates.length)],
        city: sampleCities[Math.floor(Math.random() * sampleCities.length)],
        purchase_tier: 'Returning'
      }
    )
  }

  return (
    <div className="space-y-6">
      {/* Settings Card */}
      <div className="card">
        <div className="flex items-center space-x-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-google-blue/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-google-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-dark-text">Content Settings</h3>
            <p className="text-sm text-dark-textMuted">Configure your content generation parameters</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-dark-text mb-2">Content Type</label>
            <select
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="input-field"
            >
              <option value="social">Social Media Post</option>
              <option value="email">Email Campaign</option>
              <option value="blog">Blog Article</option>
              <option value="ad">Advertisement</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text mb-2">Topic</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="input-field"
              placeholder="e.g., Summer Sale"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-dark-text mb-2">Additional Context</label>
            <input
              type="text"
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              className="input-field"
              placeholder="Any specific requirements..."
            />
          </div>

          <div className="flex flex-col justify-end">
            <label className="flex items-center space-x-3 p-3 bg-dark-surfaceHover rounded-lg cursor-pointer hover:bg-dark-surface transition-colors">
              <input
                type="checkbox"
                checked={includeImage}
                onChange={(e) => setIncludeImage(e.target.checked)}
                className="h-4 w-4 accent-google-blue rounded"
              />
              <span className="text-sm text-dark-text">Include Image</span>
            </label>
          </div>
        </div>

        {/* Image Source Selection */}
        {includeImage && (
          <div className="mb-6 p-4 rounded-xl bg-dark-surfaceHover border border-dark-border">
            <div className="flex items-center space-x-2 mb-3">
              <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h4 className="text-sm font-medium text-dark-text">Image Source</h4>
            </div>
            <div className="flex space-x-3">
              <button
                type="button"
                onClick={() => setImageSource('ai')}
                className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                  imageSource === 'ai'
                    ? 'border-google-blue bg-google-blue/10 text-google-blue'
                    : 'border-dark-border text-dark-textMuted hover:border-dark-textMuted'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span className="font-medium">AI Generated</span>
                </div>
                <p className="text-xs mt-1 opacity-70">Gemini Nano Banana</p>
              </button>
              <button
                type="button"
                onClick={() => setImageSource('freepik')}
                className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                  imageSource === 'freepik'
                    ? 'border-google-green bg-google-green/10 text-google-green'
                    : 'border-dark-border text-dark-textMuted hover:border-dark-textMuted'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="font-medium">Freepik Stock</span>
                </div>
                <p className="text-xs mt-1 opacity-70">Vectors & Photos</p>
              </button>
            </div>
          </div>
        )}

        {/* Product Images Upload Section */}
        <div className="mb-6 p-4 rounded-xl bg-dark-surfaceHover border border-dark-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <h4 className="text-sm font-medium text-dark-text">Product Images</h4>
                <p className="text-xs text-dark-textMuted">Upload images of specific products/clothes to feature in your content</p>
              </div>
            </div>
            <label className="btn-secondary text-sm px-4 py-2 cursor-pointer">
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleProductImageUpload}
              />
              <span className="flex items-center space-x-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>Add Images</span>
              </span>
            </label>
          </div>

          {/* Uploaded Images Preview */}
          {productImages.length > 0 ? (
            <div className="flex flex-wrap gap-3 mt-3">
              {productImages.map((img) => (
                <div key={img.id} className="relative group">
                  <img
                    src={`data:image/png;base64,${img.base64}`}
                    alt={img.name}
                    className="h-20 w-20 rounded-lg object-cover border border-dark-border"
                  />
                  <button
                    onClick={() => removeProductImage(img.id)}
                    className="absolute -top-2 -right-2 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-1 py-0.5 truncate rounded-b-lg">
                    {img.name.slice(0, 10)}...
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 p-4 border-2 border-dashed border-dark-border rounded-lg text-center">
              <p className="text-sm text-dark-textMuted">No product images added yet</p>
              <p className="text-xs text-dark-textMuted mt-1">Upload images to feature specific products in generated content</p>
            </div>
          )}
        </div>

        <button
          onClick={() => generateMutation.mutate()}
          disabled={generateMutation.isLoading}
          className="btn-primary px-8"
        >
          {generateMutation.isLoading ? (
            <span className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              <span>Generating Content...</span>
            </span>
          ) : (
            <span className="flex items-center space-x-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Generate Content</span>
            </span>
          )}
        </button>

        {generateMutation.isError && (
          <div className="mt-4 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {(generateMutation.error as Error)?.message || 'Failed to generate content. Please try again.'}
          </div>
        )}
      </div>

      {/* Generated Content Card */}
      <div className="card min-h-[400px]">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-lg bg-google-green/10 flex items-center justify-center">
              <svg className="w-5 h-5 text-google-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-dark-text">Generated Content</h3>
              <p className="text-sm text-dark-textMuted">AI-powered personalized content for {persona.external_user_id}</p>
            </div>
          </div>

          {generatedContent && (
            <div className="flex items-center space-x-2">
              <span className="text-xs px-3 py-1.5 bg-google-blue/10 text-google-blue rounded-full font-medium">
                Personalized
              </span>
              <span className="text-xs px-3 py-1.5 bg-dark-surfaceHover rounded-full text-dark-textMuted capitalize">
                {contentType}
              </span>
            </div>
          )}
        </div>

        {generatedContent ? (
          <div className="space-y-6">
            {/* Finalized Badge */}
            {isFinalized && (
              <div className="p-4 rounded-xl bg-google-green/10 border border-google-green/20 flex items-center space-x-3">
                <svg className="w-6 h-6 text-google-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-google-green font-medium">Content Finalized & Copied!</p>
                  <p className="text-sm text-google-green/70">Ready to paste and use</p>
                </div>
              </div>
            )}

            {/* Regional Optimization Banner */}
            {demographicInsights && demographicInsights.top_region && demographicInsights.total_interactions > 5 && (
              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-semibold text-cyan-400">✨ Regionally Optimized Content</h4>
                      <span className="text-xs px-2 py-1 bg-cyan-500/20 text-cyan-300 rounded-full">
                        Auto-Enhanced
                      </span>
                    </div>
                    <p className="text-sm text-dark-textMuted mb-3">
                      This content has been automatically tailored for <span className="text-cyan-400 font-medium">{demographicInsights.top_region} India</span> based on
                      {' '}<span className="text-cyan-400 font-medium">{demographicInsights.total_interactions}</span> interactions
                      {demographicInsights.top_age_group && ` from ${demographicInsights.top_age_group} age group`}
                      {demographicInsights.top_device && `, optimized for ${demographicInsights.top_device} devices`}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {demographicInsights.top_region && (
                        <span className="text-xs px-3 py-1.5 bg-cyan-500/10 text-cyan-300 rounded-full">
                          📍 {demographicInsights.top_region} Region
                        </span>
                      )}
                      {demographicInsights.top_age_group && (
                        <span className="text-xs px-3 py-1.5 bg-cyan-500/10 text-cyan-300 rounded-full">
                          👥 {demographicInsights.top_age_group}
                        </span>
                      )}
                      {demographicInsights.top_device && (
                        <span className="text-xs px-3 py-1.5 bg-cyan-500/10 text-cyan-300 rounded-full">
                          📱 {demographicInsights.top_device}
                        </span>
                      )}
                      {demographicInsights.top_time && (
                        <span className="text-xs px-3 py-1.5 bg-cyan-500/10 text-cyan-300 rounded-full">
                          ⏰ Peak {demographicInsights.top_time}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Text Content - Editable or Display Mode */}
            {isEditing ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-dark-text">Edit Content</label>
                  <span className="text-xs text-dark-textMuted">Make changes directly</span>
                </div>
                <textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  className="w-full p-4 bg-dark-surfaceHover rounded-xl border border-google-blue/50 text-dark-text min-h-[200px] focus:outline-none focus:border-google-blue resize-y"
                  placeholder="Edit your content here..."
                />
                <div className="flex space-x-3">
                  <button
                    onClick={handleSaveEdit}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Save Changes</span>
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false)
                      setEditedContent(generatedContent.text_content)
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-dark-surfaceHover rounded-xl border border-dark-border relative group">
                <p className="text-dark-text whitespace-pre-wrap leading-relaxed">
                  {generatedContent.text_content}
                </p>
                <button
                  onClick={handleStartEditing}
                  className="absolute top-3 right-3 p-2 rounded-lg bg-dark-surface/80 text-dark-textMuted hover:text-dark-text opacity-0 group-hover:opacity-100 transition-opacity"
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
              <div className="p-5 rounded-xl bg-gradient-to-r from-google-blue/5 to-cyan-500/5 border border-google-blue/10">
                <div className="flex items-center space-x-2 mb-4">
                  <svg className="w-5 h-5 text-google-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  <h4 className="font-medium text-dark-text">Comments & Revisions</h4>
                  <span className="text-xs text-dark-textMuted ml-2">Add feedback to get AI updates</span>
                </div>

                {/* Comments History */}
                {comments.length > 0 && (
                  <div className="mb-4 max-h-48 overflow-y-auto space-y-3 pr-2">
                    {comments.map((comment, idx) => (
                      <div
                        key={idx}
                        className={`flex ${comment.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] px-4 py-2.5 rounded-2xl ${
                            comment.type === 'user'
                              ? 'bg-google-blue text-white rounded-br-md'
                              : 'bg-dark-surfaceHover text-dark-text rounded-bl-md border border-dark-border'
                          }`}
                        >
                          <p className="text-sm">{comment.text}</p>
                          <p className={`text-xs mt-1 ${comment.type === 'user' ? 'text-white/60' : 'text-dark-textMuted'}`}>
                            {comment.type === 'user' ? 'You' : 'AI'} • {comment.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))}
                    {refineMutation.isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-dark-surfaceHover text-dark-text rounded-2xl rounded-bl-md border border-dark-border px-4 py-3">
                          <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                              <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                              <div className="w-2 h-2 bg-google-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                            </div>
                            <span className="text-sm text-dark-textMuted">AI is updating...</span>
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
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 input-field"
                    placeholder="Add a comment... (e.g., 'Make it shorter', 'Add discount info')"
                    onKeyPress={(e) => e.key === 'Enter' && newComment && handleAddComment()}
                  />
                  <button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || refineMutation.isLoading}
                    className="btn-primary flex items-center space-x-2 px-5"
                  >
                    {refineMutation.isLoading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                        <span>Updating...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                        <span>Send</span>
                      </>
                    )}
                  </button>
                </div>

                {comments.length === 0 && (
                  <p className="text-xs text-dark-textMuted mt-3 text-center">
                    Add comments to request changes. AI will update the content based on your feedback.
                  </p>
                )}
              </div>
            )}

            {/* Generated Image */}
            {generatedContent.image_url && (
              <div className="rounded-xl overflow-hidden border border-dark-border">
                <img
                  src={generatedContent.image_url}
                  alt="Generated content"
                  className="w-full h-auto max-h-[500px] object-contain bg-dark-surfaceHover"
                />
                {generatedContent.image_source && (
                  <div className="p-3 bg-dark-surface text-sm text-dark-textMuted flex items-center justify-center space-x-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Generated with {generatedContent.image_source === 'generated' ? 'Gemini' : generatedContent.image_source}</span>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-dark-border">
              {!isFinalized ? (
                <>
                  <button
                    onClick={handleFinalize}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>Finalize & Copy</span>
                  </button>
                  <button
                    onClick={handleStartEditing}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span>Edit Manually</span>
                  </button>
                  <button
                    onClick={() => generateMutation.mutate()}
                    disabled={generateMutation.isLoading}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>Start Over</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => navigator.clipboard.writeText(generatedContent.text_content)}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>Copy Again</span>
                  </button>
                  <button
                    onClick={() => setIsFinalized(false)}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                    <span>Continue Editing</span>
                  </button>
                  <button
                    onClick={() => {
                      setGeneratedContent(null)
                      setIsFinalized(false)
                      setEditedContent('')
                      setComments([])
                      setNewComment('')
                    }}
                    className="btn-secondary flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    <span>Create New</span>
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-dark-textMuted">
            <div className="h-20 w-20 rounded-2xl bg-dark-surfaceHover flex items-center justify-center mb-6">
              <svg className="w-10 h-10 text-dark-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <h4 className="text-lg font-medium text-dark-text mb-2">Ready to Generate</h4>
            <p className="text-sm text-center max-w-md">
              Configure your settings above and click "Generate Content" to create personalized marketing content for {persona.external_user_id}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

// Insights Panel
function InsightsPanel({ persona }: { persona: Persona }) {
  const [activeTab, setActiveTab] = useState<'preferences' | 'demographics'>('preferences')

  const { data: insights, isLoading } = useQuery(
    ['persona-insights', persona.id],
    () => api.getPersonaInsights(persona.id),
    { retry: 1 }
  )

  const { data: demographicInsights, isLoading: isDemoLoading } = useQuery(
    ['persona-demographic-insights', persona.id],
    () => api.getPersonaDemographicInsights(persona.id),
    { retry: 1 }
  )

  if (isLoading || isDemoLoading) {
    return (
      <div className="card min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-3 border-google-green border-t-transparent"></div>
          <span className="text-dark-textMuted">Analyzing persona insights...</span>
        </div>
      </div>
    )
  }

  if (!insights) {
    return (
      <div className="card min-h-[400px] flex items-center justify-center text-dark-textMuted">
        <div className="text-center">
          <p className="text-lg mb-2">Unable to load insights</p>
          <p className="text-sm">Make sure the persona has interaction data.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-lg bg-google-green/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-google-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-dark-text">Persona Insights</h3>
            <p className="text-sm text-dark-textMuted">AI-generated analysis for {persona.external_user_id}</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex space-x-2 p-1 bg-dark-surfaceHover rounded-lg">
          <button
            onClick={() => setActiveTab('preferences')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'preferences'
                ? 'bg-google-blue text-white shadow-lg'
                : 'text-dark-textMuted hover:text-dark-text'
            }`}
          >
            Preferences
          </button>
          <button
            onClick={() => setActiveTab('demographics')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'demographics'
                ? 'bg-cyan-500 text-white shadow-lg'
                : 'text-dark-textMuted hover:text-dark-text'
            }`}
          >
            Demographics
          </button>
        </div>
      </div>

      {activeTab === 'preferences' ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Preferences */}
            <div className="space-y-6">
              {insights.likes.length > 0 && (
                <div>
                  <h4 className="flex items-center space-x-2 text-sm font-medium text-dark-text mb-3">
                    <span className="text-emerald-400">+</span>
                    <span>Likes</span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {insights.likes.map((like: string, idx: number) => (
                      <span key={idx} className="px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-sm">
                        {like}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {insights.dislikes.length > 0 && (
                <div>
                  <h4 className="flex items-center space-x-2 text-sm font-medium text-dark-text mb-3">
                    <span className="text-red-400">-</span>
                    <span>Dislikes</span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {insights.dislikes.map((dislike: string, idx: number) => (
                      <span key={idx} className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-sm">
                        {dislike}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {insights.preferred_channels.length > 0 && (
                <div>
                  <h4 className="flex items-center space-x-2 text-sm font-medium text-dark-text mb-3">
                    <span className="text-cyan-400">#</span>
                    <span>Preferred Channels</span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {insights.preferred_channels.map((channel: string, idx: number) => (
                      <span key={idx} className="px-3 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-sm">
                        {channel}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Stats & Recommendations */}
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-dark-surfaceHover">
                  <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Tone</p>
                  <p className="text-dark-text font-semibold">{insights.preferred_tone || 'Professional'}</p>
                </div>
                <div className="p-4 rounded-xl bg-dark-surfaceHover">
                  <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Format</p>
                  <p className="text-dark-text font-semibold">{insights.preferred_format || 'Standard'}</p>
                </div>
              </div>

              {insights.recommendations.length > 0 && (
                <div className="p-4 rounded-xl bg-gradient-to-br from-google-blue/5 to-cyan-500/5 border border-google-blue/10">
                  <h4 className="flex items-center space-x-2 text-sm font-medium text-dark-text mb-3">
                    <span className="text-yellow-400">*</span>
                    <span>AI Recommendations</span>
                  </h4>
                  <ul className="space-y-2">
                    {insights.recommendations.map((rec: string, idx: number) => (
                      <li key={idx} className="flex items-start space-x-2 text-sm text-dark-textMuted">
                        <span className="text-google-blue mt-0.5">-</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {insights.likes.length === 0 && insights.dislikes.length === 0 && (
            <div className="text-center py-12 text-dark-textMuted">
              <p className="text-lg mb-2">No insights yet</p>
              <p className="text-sm">Add interactions to build this persona's profile.</p>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Demographics Tab Content */}
          {demographicInsights && demographicInsights.total_interactions > 0 ? (
            <div className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-gradient-to-br from-google-blue/10 to-google-blue/5 border border-google-blue/20">
                  <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Total Interactions</p>
                  <p className="text-2xl font-bold text-google-blue">{demographicInsights.total_interactions}</p>
                </div>
                {demographicInsights.top_region && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/20">
                    <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Top Region</p>
                    <p className="text-lg font-semibold text-purple-400">{demographicInsights.top_region}</p>
                  </div>
                )}
                {demographicInsights.top_age_group && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 border border-cyan-500/20">
                    <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Top Age Group</p>
                    <p className="text-lg font-semibold text-cyan-400">{demographicInsights.top_age_group}</p>
                  </div>
                )}
                {demographicInsights.top_device && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-orange-500/10 to-orange-500/5 border border-orange-500/20">
                    <p className="text-dark-textMuted text-xs uppercase tracking-wide mb-1">Top Device</p>
                    <p className="text-lg font-semibold text-orange-400">{demographicInsights.top_device}</p>
                  </div>
                )}
              </div>

              {/* Regional Breakdown */}
              {Object.keys(demographicInsights.regional_breakdown || {}).length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-dark-text mb-4 flex items-center space-x-2">
                    <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    <span>Regional Distribution</span>
                  </h4>
                  <div className="space-y-3">
                    {Object.entries(demographicInsights.regional_breakdown).map(([region, data]: [string, any]) => {
                      const percentage = ((data.count / demographicInsights.total_interactions) * 100).toFixed(1)
                      return (
                        <div key={region} className="p-4 rounded-xl bg-dark-surfaceHover border border-dark-border hover:border-purple-500/30 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-dark-text">{region}</span>
                            <div className="flex items-center space-x-3">
                              <span className="text-sm text-emerald-400">{data.positive} positive</span>
                              <span className="text-sm text-red-400">{data.negative} negative</span>
                              <span className="text-lg font-bold text-purple-400">{data.count}</span>
                            </div>
                          </div>
                          <div className="w-full bg-dark-surface rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-purple-500 to-purple-400 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <p className="text-xs text-dark-textMuted mt-1">{percentage}% of total interactions</p>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Age & Gender Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Age Groups */}
                {Object.keys(demographicInsights.age_breakdown || {}).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-dark-text mb-4 flex items-center space-x-2">
                      <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span>Age Groups</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(demographicInsights.age_breakdown).map(([age, count]: [string, any]) => (
                        <div key={age} className="p-4 rounded-xl bg-dark-surfaceHover border border-cyan-500/20 text-center hover:border-cyan-500/50 transition-colors">
                          <div className="text-3xl font-bold text-cyan-400 mb-1">{count}</div>
                          <div className="text-xs text-dark-textMuted uppercase tracking-wide">{age}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gender Breakdown */}
                {Object.keys(demographicInsights.gender_breakdown || {}).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-dark-text mb-4 flex items-center space-x-2">
                      <svg className="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span>Gender Distribution</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(demographicInsights.gender_breakdown).map(([gender, count]: [string, any]) => (
                        <div key={gender} className="p-4 rounded-xl bg-dark-surfaceHover border border-pink-500/20 text-center hover:border-pink-500/50 transition-colors">
                          <div className="text-3xl font-bold text-pink-400 mb-1">{count}</div>
                          <div className="text-xs text-dark-textMuted uppercase tracking-wide">{gender}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Device & Time Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Device Types */}
                {Object.keys(demographicInsights.device_breakdown || {}).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-dark-text mb-4 flex items-center space-x-2">
                      <svg className="w-5 h-5 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      <span>Device Types</span>
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(demographicInsights.device_breakdown).map(([device, count]: [string, any]) => {
                        const percentage = ((count / demographicInsights.total_interactions) * 100).toFixed(1)
                        return (
                          <div key={device} className="p-3 rounded-lg bg-dark-surfaceHover border border-orange-500/20 flex items-center justify-between hover:border-orange-500/50 transition-colors">
                            <span className="text-dark-text">{device}</span>
                            <div className="flex items-center space-x-3">
                              <span className="text-xs text-dark-textMuted">{percentage}%</span>
                              <span className="text-lg font-bold text-orange-400">{count}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Time of Day */}
                {Object.keys(demographicInsights.time_breakdown || {}).length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-dark-text mb-4 flex items-center space-x-2">
                      <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Peak Engagement Times</span>
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {Object.entries(demographicInsights.time_breakdown).map(([time, count]: [string, any]) => (
                        <div key={time} className="p-3 rounded-lg bg-dark-surfaceHover border border-yellow-500/20 text-center hover:border-yellow-500/50 transition-colors">
                          <div className="text-2xl font-bold text-yellow-400 mb-1">{count}</div>
                          <div className="text-xs text-dark-textMuted uppercase tracking-wide">{time}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Recommendations */}
              {demographicInsights.recommendations && demographicInsights.recommendations.length > 0 && (
                <div className="p-5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20">
                  <h4 className="flex items-center space-x-2 text-sm font-medium text-dark-text mb-4">
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span>AI-Powered Recommendations</span>
                  </h4>
                  <ul className="space-y-3">
                    {demographicInsights.recommendations.map((rec: string, idx: number) => (
                      <li key={idx} className="flex items-start space-x-3 text-sm text-dark-text">
                        <span className="text-emerald-400 mt-0.5 flex-shrink-0">→</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 text-dark-textMuted">
              <div className="h-20 w-20 rounded-2xl bg-dark-surfaceHover flex items-center justify-center mb-6 mx-auto">
                <svg className="w-10 h-10 text-dark-textMuted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <p className="text-lg mb-2">No demographic data yet</p>
              <p className="text-sm max-w-md mx-auto">Start generating and finalizing content to collect interaction data. Demographics will appear as users engage with your persona.</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
