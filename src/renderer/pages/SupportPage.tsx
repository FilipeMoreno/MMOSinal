import React from 'react'
import { Button } from '../components/ui/button'
import { SupportManager } from '../components/SupportManager'

interface SupportPageProps {
  onNavigateBack: () => void
}

export default function SupportPage({ onNavigateBack }: SupportPageProps) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={onNavigateBack}>
              ← Voltar
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Suporte Técnico</h1>
              <p className="text-muted-foreground">Obtenha ajuda especializada</p>
            </div>
          </div>
        </header>
        <SupportManager />
      </div>
    </div>
  )
}