import Head from 'next/head'
import Layout from '@/components/Layout'
import PersonaList from '@/components/PersonaList'
import ServiceStatus from '@/components/ServiceStatus'

export default function Home() {
  return (
    <>
      <Head>
        <title>Persona - AI Marketing Studio</title>
        <meta name="description" content="Create brand personas with style memory. Generate consistent, on-brand content with AI." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Layout>
        <div className="min-h-screen">
          {/* Header */}
          <header className="border-b border-dark-border bg-dark-bg/80 backdrop-blur-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-6">
              <div className="flex items-center justify-between h-16">
                {/* Logo - Matching the Persona brand */}
                <div className="flex items-center space-x-3">
                  {/* P icon with speech bubble cutout */}
                  <div className="w-10 h-10 rounded-lg bg-[#E8DED1] flex items-center justify-center relative">
                    <span className="text-[#1a1a1a] font-bold text-xl">P</span>
                    {/* Speech bubble tail */}
                    <div className="absolute -bottom-0.5 left-1 w-2 h-2 bg-[#E8DED1] rotate-45"></div>
                  </div>
                  <span className="font-medium text-[#E8DED1] text-xl tracking-wide">Persona</span>
                </div>

                {/* Right side */}
                <div className="flex items-center space-x-4">
                  <ServiceStatus />
                </div>
              </div>
            </div>
          </header>

          {/* Hero */}
          <div className="max-w-7xl mx-auto px-6 pt-12 pb-8">
            {/* Badge */}
            <div className="flex justify-center mb-6">
              <div className="inline-flex items-center px-4 py-2 rounded-full bg-[#E8DED1]/10 border border-[#E8DED1]/20">
                <span className="w-2 h-2 rounded-full bg-google-green mr-2 animate-pulse"></span>
                <span className="text-sm text-[#E8DED1] font-medium">Powered by Gemini 2.5 Flash & Nano Banana</span>
              </div>
            </div>

            {/* Title */}
            <div className="text-center mb-10">
              <h1 className="text-4xl md:text-5xl font-medium mb-4 tracking-wide text-[#E8DED1]">
                Persona
              </h1>
              <p className="text-lg text-dark-textMuted max-w-xl mx-auto leading-relaxed">
                Create brand personas with style memory. Generate consistent, on-brand content with AI.
              </p>
            </div>
          </div>

          {/* Main Content */}
          <div className="max-w-7xl mx-auto px-6 pb-16">
            <PersonaList />
          </div>
        </div>
      </Layout>
    </>
  )
}
