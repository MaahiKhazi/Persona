import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { api, RegionalInsightResponse, AllRegionsOverview } from '@/lib/api'
import { Insight, Persona } from '@/types'
import Tooltip from './Tooltip'
import EmptyState from './EmptyState'

const insightTypes = [
  {
    value: 'regional',
    label: 'Regional Insights',
    icon: '🗺️',
    description: 'Area-wise product analysis - see what sells where',
  },
  {
    value: 'market',
    label: 'Market Insights',
    icon: '📈',
    description: 'Analyze market trends and patterns',
  },
  {
    value: 'persona',
    label: 'Persona Insights',
    icon: '👤',
    description: 'Get insights about customer personas',
  },
]

const REGIONS = ['North', 'South', 'East', 'West', 'Central']

const regionColors: Record<string, string> = {
  North: 'from-blue-500 to-blue-600',
  South: 'from-green-500 to-green-600',
  East: 'from-purple-500 to-purple-600',
  West: 'from-orange-500 to-orange-600',
  Central: 'from-pink-500 to-pink-600',
}

const regionIcons: Record<string, string> = {
  North: '🏔️',
  South: '🌴',
  East: '🌅',
  West: '🌊',
  Central: '🏛️',
}

export default function InsightsDashboard() {
  const queryClient = useQueryClient()
  const [insightType, setInsightType] = useState<string>('regional')
  const [personaId, setPersonaId] = useState<string>('')
  const [selectedRegion, setSelectedRegion] = useState<string>('North')
  const [showRegionalDetail, setShowRegionalDetail] = useState<boolean>(false)
  const [uploadStatus, setUploadStatus] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fetch available personas
  const { data: personas } = useQuery<Persona[]>(
    'personas',
    () => api.getPersonas(),
    { retry: 1 }
  )

  const { data: insights, isLoading, refetch } = useQuery<Insight[]>(
    ['insights', insightType],
    () => api.getInsights(insightType),
    {
      retry: 1,
      enabled: insightType !== 'regional',
    }
  )

  // Regional insights queries
  const { data: regionalOverview, isLoading: isLoadingOverview, refetch: refetchOverview } = useQuery<AllRegionsOverview>(
    'regionalOverview',
    () => api.getRegionalOverview(),
    {
      retry: 1,
      enabled: insightType === 'regional',
    }
  )

  const { data: regionalDetail, isLoading: isLoadingRegional } = useQuery<RegionalInsightResponse>(
    ['regionalInsight', selectedRegion],
    () => api.getRegionalInsight(selectedRegion),
    {
      retry: 1,
      enabled: insightType === 'regional' && showRegionalDetail,
    }
  )

  const generateInsightMutation = useMutation(
    (data: { insight_type: string; persona_id?: number; scope: string }) =>
      api.generateInsight(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('insights')
        refetch()
      },
    }
  )

  const generateRegionalMutation = useMutation(
    (regionName: string) => api.getRegionalInsight(regionName),
    {
      onSuccess: (data) => {
        queryClient.setQueryData(['regionalInsight', data.region_name], data)
        setShowRegionalDetail(true)
      },
    }
  )

  // CSV Upload mutation
  const uploadCSVMutation = useMutation(
    (file: File) => api.uploadRegionalCSV(file),
    {
      onSuccess: (result) => {
        if (result.success) {
          setUploadStatus(`Uploaded ${result.row_count} rows successfully!`)
          queryClient.invalidateQueries('regionalOverview')
          queryClient.invalidateQueries('regionalInsight')
          refetchOverview()
        } else {
          setUploadStatus(`Error: ${result.message}`)
        }
        setTimeout(() => setUploadStatus(''), 3000)
      },
      onError: (error: any) => {
        setUploadStatus(`Upload failed: ${error.message}`)
        setTimeout(() => setUploadStatus(''), 3000)
      }
    }
  )

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      uploadCSVMutation.mutate(file)
    }
  }

  const handleDownloadTemplate = async () => {
    try {
      const template = await api.getCSVTemplate()
      const blob = new Blob([template], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'regional_sales_template.csv'
      a.click()
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleGenerateInsight = () => {
    if (insightType === 'persona' && !personaId) {
      return
    }

    if (insightType === 'regional') {
      generateRegionalMutation.mutate(selectedRegion)
      return
    }

    generateInsightMutation.mutate({
      insight_type: insightType,
      persona_id: personaId ? parseInt(personaId) : undefined,
      scope: personaId ? 'individual' : 'aggregate',
    })
  }

  const currentInsightType = insightTypes.find(t => t.value === insightType)
  const isGenerating = generateInsightMutation.isLoading || generateRegionalMutation.isLoading

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="card">
        <h2 className="text-2xl font-bold text-dark-text mb-2 flex items-center space-x-2">
          <span>📊</span>
          <span>Insights Dashboard</span>
        </h2>
        <p className="text-dark-textMuted leading-relaxed">
          Analyze regional sales data to understand what products sell where. Upload your CSV data and get instant insights.
        </p>
      </div>

      {/* Controls */}
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-dark-text mb-2">
              Insight Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {insightTypes.map((type) => (
                <button
                  key={type.value}
                  onClick={() => {
                    setInsightType(type.value)
                    setShowRegionalDetail(false)
                  }}
                  className={`
                    p-3 rounded-lg border transition-all duration-200 text-left
                    ${insightType === type.value
                      ? 'border-cyan-500 bg-cyan-500/10 text-cyan-400'
                      : 'border-dark-border bg-dark-surfaceHover text-dark-textMuted hover:border-cyan-500/50'
                    }
                  `}
                >
                  <div className="text-lg mb-1">{type.icon}</div>
                  <div className="text-xs font-medium">{type.label}</div>
                </button>
              ))}
            </div>
            {currentInsightType && (
              <p className="mt-2 text-xs text-dark-textMuted">
                {currentInsightType.description}
              </p>
            )}
          </div>

          {insightType === 'persona' && (
            <div className="md:w-64">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Select Persona
              </label>
              {personas && personas.length > 0 ? (
                <select
                  value={personaId}
                  onChange={(e) => setPersonaId(e.target.value)}
                  className="input-field"
                >
                  <option value="">-- Select a persona --</option>
                  {personas.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      👤 {persona.external_user_id} (ID: {persona.id})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="input-field bg-amber-500/10 border-amber-500/30 text-amber-400 text-sm">
                  No personas found
                </div>
              )}
            </div>
          )}

          {insightType === 'regional' && (
            <div className="md:w-64">
              <label className="block text-sm font-medium text-dark-text mb-2">
                Select Region
              </label>
              <select
                value={selectedRegion}
                onChange={(e) => {
                  setSelectedRegion(e.target.value)
                  setShowRegionalDetail(false)
                }}
                className="input-field"
              >
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {regionIcons[region]} {region} India
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={handleGenerateInsight}
            disabled={isGenerating || (insightType === 'persona' && !personaId)}
            className="btn-primary whitespace-nowrap"
          >
            {isGenerating ? (
              <span className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Analyzing...</span>
              </span>
            ) : (
              '📊 Analyze'
            )}
          </button>
        </div>
      </div>

      {/* CSV Upload Section - Only for Regional */}
      {insightType === 'regional' && (
        <div className="card border-dashed border-2 border-dark-border">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-dark-text flex items-center gap-2">
                <span>📁</span> Upload Sales Data
              </h3>
              <p className="text-sm text-dark-textMuted mt-1">
                Upload a CSV file with regional sales data to get insights
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleDownloadTemplate}
                className="px-4 py-2 text-sm border border-dark-border rounded-lg text-dark-textMuted hover:text-dark-text hover:border-cyan-500/50 transition-colors"
              >
                📥 Download Template
              </button>
              <input
                type="file"
                ref={fileInputRef}
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadCSVMutation.isLoading}
                className="btn-primary"
              >
                {uploadCSVMutation.isLoading ? 'Uploading...' : '📤 Upload CSV'}
              </button>
            </div>
          </div>
          {uploadStatus && (
            <div className={`mt-3 text-sm ${uploadStatus.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>
              {uploadStatus}
            </div>
          )}
        </div>
      )}

      {/* Regional Insights View */}
      {insightType === 'regional' && (
        <div className="space-y-6">
          {/* Regional Overview */}
          {isLoadingOverview ? (
            <div className="card text-center py-12">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent"></div>
                <p className="text-sm text-dark-textMuted">Loading data...</p>
              </div>
            </div>
          ) : regionalOverview && (
            <>
              {/* Region Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                {REGIONS.map((region) => {
                  const regionData = regionalOverview.regions?.find(r => r.region_name === region)
                  const isSelected = selectedRegion === region
                  return (
                    <button
                      key={region}
                      onClick={() => {
                        setSelectedRegion(region)
                        setShowRegionalDetail(false)
                      }}
                      className={`
                        p-4 rounded-xl border-2 transition-all duration-300 text-left
                        ${isSelected
                          ? 'border-cyan-400 bg-gradient-to-br ' + regionColors[region] + ' text-white shadow-lg shadow-cyan-500/20'
                          : 'border-dark-border bg-dark-surface hover:border-cyan-500/50'
                        }
                      `}
                    >
                      <div className="text-2xl mb-2">{regionIcons[region]}</div>
                      <h3 className={`font-bold ${isSelected ? 'text-white' : 'text-dark-text'}`}>
                        {region}
                      </h3>
                      <p className={`text-xs mt-1 ${isSelected ? 'text-white/80' : 'text-dark-textMuted'}`}>
                        {regionData?.total_sales?.toLocaleString() || 0} units
                      </p>
                      <p className={`text-xs ${isSelected ? 'text-white/80' : 'text-cyan-400'}`}>
                        Top: {regionData?.top_category || 'N/A'}
                      </p>
                    </button>
                  )
                })}
              </div>

              {/* Overview Stats */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-dark-text">📊 All India Overview</h3>
                  <span className="badge bg-green-500/20 text-green-400">
                    Top: {regionalOverview.top_performing_region}
                  </span>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-dark-text mb-3 flex items-center gap-2">
                      <span>🚀</span> Growth Opportunities
                    </h4>
                    <ul className="space-y-2">
                      {regionalOverview.growth_opportunities?.slice(0, 4).map((opp, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-dark-textMuted">
                          <span className="text-green-400 mt-0.5">↗</span>
                          <span>{opp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-dark-text mb-3 flex items-center gap-2">
                      <span>💡</span> Key Insights
                    </h4>
                    <ul className="space-y-2">
                      {regionalOverview.cross_region_insights?.slice(0, 4).map((insight, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-dark-textMuted">
                          <span className="text-cyan-400 mt-0.5">→</span>
                          <span>{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Regional Detail View */}
          {showRegionalDetail && regionalDetail && (
            <div className="space-y-6 animate-slide-up">
              {/* Region Header */}
              <div className={`card bg-gradient-to-r ${regionColors[selectedRegion]} text-white`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                      {regionIcons[selectedRegion]} {regionalDetail.region_name} India
                    </h2>
                    <p className="text-white/80 mt-1">
                      States: {regionalDetail.states_covered?.join(', ')}
                    </p>
                  </div>
                  <button
                    onClick={() => setShowRegionalDetail(false)}
                    className="text-white/80 hover:text-white transition-colors"
                  >
                    ✕ Close
                  </button>
                </div>
                <p className="mt-4 text-white/90">{regionalDetail.market_summary}</p>
              </div>

              {/* Top Products */}
              <div className="card">
                <h3 className="text-lg font-bold text-dark-text mb-4 flex items-center gap-2">
                  <span>🏆</span> Top Products in {selectedRegion}
                </h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {regionalDetail.top_products?.slice(0, 6).map((product, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-lg bg-dark-surfaceHover border border-dark-border"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="badge bg-cyan-500/20 text-cyan-400">
                          #{product.popularity_rank}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          product.growth_trend === 'rising'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {product.growth_trend === 'rising' ? '↗ Rising' : '→ Stable'}
                        </span>
                      </div>
                      <h4 className="font-semibold text-dark-text">{product.product_name}</h4>
                      <p className="text-xs text-dark-textMuted mt-1">{product.product_category}</p>
                      <div className="mt-3 pt-3 border-t border-dark-border flex justify-between text-xs">
                        <span className="text-dark-textMuted">Units: {product.total_sales?.toLocaleString()}</span>
                        <span className="text-green-400">₹{(product.total_revenue / 100000).toFixed(1)}L</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Category Breakdown */}
              {regionalDetail.customer_profile?.category_breakdown && (
                <div className="card">
                  <h3 className="text-lg font-bold text-dark-text mb-4 flex items-center gap-2">
                    <span>📦</span> Category Breakdown
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(regionalDetail.customer_profile.category_breakdown).map(([category, sales]: [string, any]) => (
                      <div key={category} className="p-3 rounded-lg bg-dark-surfaceHover border border-dark-border text-center">
                        <p className="text-dark-textMuted text-xs">{category}</p>
                        <p className="text-lg font-bold text-dark-text mt-1">{sales.toLocaleString()}</p>
                        <p className="text-xs text-cyan-400">units</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ad Recommendations */}
              {regionalDetail.ad_recommendations?.length > 0 && (
                <div className="card">
                  <h3 className="text-lg font-bold text-dark-text mb-4 flex items-center gap-2">
                    <span>📣</span> What to Push in {selectedRegion}
                  </h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {regionalDetail.ad_recommendations?.map((ad, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-lg bg-dark-surfaceHover border border-dark-border"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-semibold text-dark-text capitalize">{ad.ad_type} Campaign</span>
                          <span className={`text-xs px-2 py-1 rounded ${
                            ad.budget_allocation === 'high'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {ad.budget_allocation} priority
                          </span>
                        </div>
                        <p className="text-sm text-dark-textMuted">{ad.target_audience}</p>
                        <div className="mt-3 pt-3 border-t border-dark-border">
                          <p className="text-xs text-cyan-400 mb-2">Products to push:</p>
                          <div className="flex flex-wrap gap-1">
                            {ad.recommended_products?.map((product, pidx) => (
                              <span key={pidx} className="text-xs px-2 py-1 bg-dark-surface rounded">
                                {product}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actionable Insights */}
              <div className="card border-cyan-500/30 bg-cyan-500/5">
                <h3 className="text-lg font-bold text-dark-text mb-4 flex items-center gap-2">
                  <span>💡</span> Key Takeaways
                </h3>
                <ul className="space-y-3">
                  {regionalDetail.actionable_insights?.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-dark-text">{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Loading state for regional detail */}
          {isLoadingRegional && showRegionalDetail && (
            <div className="card text-center py-12">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent"></div>
                <p className="text-sm text-dark-textMuted">Analyzing {selectedRegion} data...</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Standard Insights Grid (for non-regional types) */}
      {insightType !== 'regional' && (
        <>
          {isLoading ? (
            <div className="card text-center py-12">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent"></div>
                <p className="text-sm text-dark-textMuted">Loading insights...</p>
              </div>
            </div>
          ) : insights && insights.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {insights.map((insight) => (
                <div key={insight.id} className="card card-hover animate-slide-up">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">
                        {insight.insight_type === 'market' ? '📈' :
                         insight.insight_type === 'persona' ? '👤' : '🔍'}
                      </span>
                      <h3 className="text-lg font-semibold text-dark-text">{insight.title}</h3>
                    </div>
                    <span className="badge">
                      {insight.insight_type}
                    </span>
                  </div>

                  <p className="text-dark-textMuted mb-4 leading-relaxed">{insight.description}</p>

                  {insight.recommendations && insight.recommendations.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-dark-border">
                      <h4 className="text-sm font-semibold text-dark-text mb-3 flex items-center space-x-2">
                        <span>💡</span>
                        <span>Recommendations</span>
                      </h4>
                      <ul className="space-y-2">
                        {insight.recommendations.map((rec, idx) => (
                          <li key={idx} className="flex items-start space-x-2 text-sm text-dark-textMuted">
                            <span className="text-cyan-400 mt-1">→</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-dark-border flex items-center justify-between">
                    <span className="text-xs text-dark-textMuted">
                      {new Date(insight.created_at).toLocaleString()}
                    </span>
                    <button
                      onClick={() => {
                        const text = `${insight.title}\n\n${insight.description}\n\nRecommendations:\n${insight.recommendations?.join('\n') || 'None'}`
                        navigator.clipboard.writeText(text)
                      }}
                      className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      📋 Copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="📊"
              title="No Insights Yet"
              description="Generate insights to analyze your data."
              action={
                <button
                  onClick={handleGenerateInsight}
                  disabled={isGenerating || (insightType === 'persona' && !personaId)}
                  className="btn-primary"
                >
                  Generate Insight
                </button>
              }
            />
          )}
        </>
      )}
    </div>
  )
}
