import { ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui/button'
import { SettingsManager } from '../components/SettingsManager'

interface SettingsPageProps {
  onThemeChange: () => void
  currentTheme: 'light' | 'dark'
  onNavigateBack: () => void
  onShortcutsChanged?: () => void
}

function SettingsPage({ onThemeChange, currentTheme, onNavigateBack, onShortcutsChanged }: SettingsPageProps) {

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-6">
        <header className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateBack}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-primary">Configurações</h1>
          <p className="text-muted-foreground mt-2">Gerencie as configurações do sistema</p>
        </header>
        
        <main>
          <SettingsManager onThemeChange={onThemeChange} currentTheme={currentTheme} onShortcutsChanged={onShortcutsChanged} />
        </main>
      </div>
    </div>
  )
}

export default SettingsPage