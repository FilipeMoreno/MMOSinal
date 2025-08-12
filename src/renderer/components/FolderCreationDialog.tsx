import React from 'react'
import { FolderPlus, AlertCircle, CheckCircle2, Loader2, Folder, Lightbulb } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Alert, AlertDescription } from './ui/alert'
import { Badge } from './ui/badge'
import { useFolderManager } from '../hooks/useFolderManager'

interface FolderCreationDialogProps {
  trigger?: React.ReactNode
  onFolderCreated?: (folderName: string) => void
}

interface FormData {
  name: string
  displayName: string
}

interface FormErrors {
  name?: string
  displayName?: string
}

const SUGGESTED_FOLDERS = [
  { name: 'eventos', displayName: 'Eventos Especiais', icon: '🎉' },
  { name: 'natal', displayName: 'Músicas de Natal', icon: '🎄' },
  { name: 'pascoa', displayName: 'Músicas de Páscoa', icon: '🐰' },
  { name: 'formatura', displayName: 'Cerimônia de Formatura', icon: '🎓' },
  { name: 'recreio', displayName: 'Música do Recreio', icon: '🏃' },
  { name: 'competicoes', displayName: 'Competições Esportivas', icon: '🏆' }
]

export function FolderCreationDialog({ trigger, onFolderCreated }: FolderCreationDialogProps) {
  const { createFolder, validateFolderName, checkFolderExists, sanitizeFolderName } = useFolderManager()
  
  const [open, setOpen] = React.useState(false)
  const [formData, setFormData] = React.useState<FormData>({ name: '', displayName: '' })
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [step, setStep] = React.useState<'input' | 'suggestions'>('input')
  const [previewName, setPreviewName] = React.useState('')

  // Real-time validation
  React.useEffect(() => {
    if (!formData.name.trim()) {
      setErrors(prev => ({ ...prev, name: undefined }))
      setPreviewName('')
      return
    }

    const validation = validateFolderName(formData.name)
    const sanitized = sanitizeFolderName(formData.name)
    const exists = checkFolderExists(sanitized)
    
    setPreviewName(sanitized)
    
    if (!validation.isValid) {
      setErrors(prev => ({ ...prev, name: validation.error }))
    } else if (exists) {
      setErrors(prev => ({ ...prev, name: 'Uma pasta com este nome já existe' }))
    } else {
      setErrors(prev => ({ ...prev, name: undefined }))
    }
  }, [formData.name, validateFolderName, checkFolderExists, sanitizeFolderName])

  const handleInputChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Auto-fill display name if empty
    if (field === 'name' && !formData.displayName) {
      const displayName = value
        .replace(/[_-]/g, ' ')
        .replace(/\w\S*/g, txt => 
          txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
        )
      setFormData(prev => ({ ...prev, displayName }))
    }
  }

  const handleSuggestionSelect = (suggestion: typeof SUGGESTED_FOLDERS[0]) => {
    setFormData({
      name: suggestion.name,
      displayName: suggestion.displayName
    })
    setStep('input')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (errors.name || !formData.name.trim()) return
    
    setIsSubmitting(true)
    
    try {
      const success = await createFolder(formData.name, formData.displayName)
      
      if (success) {
        const sanitized = sanitizeFolderName(formData.name)
        onFolderCreated?.(sanitized)
        handleClose()
      }
    } catch (error) {
      console.error('Error creating folder:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setOpen(false)
    setFormData({ name: '', displayName: '' })
    setErrors({})
    setStep('input')
    setPreviewName('')
    setIsSubmitting(false)
  }

  const isValid = !errors.name && formData.name.trim() && formData.displayName.trim()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm">
            <FolderPlus className="h-4 w-4 mr-2" />
            Nova Pasta
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderPlus className="h-5 w-5" />
            {step === 'input' ? 'Criar Nova Pasta' : 'Escolher Pasta Sugerida'}
          </DialogTitle>
          <DialogDescription>
            {step === 'input' 
              ? 'Crie uma nova pasta personalizada para organizar suas músicas.'
              : 'Escolha uma das pastas sugeridas ou crie uma personalizada.'
            }
          </DialogDescription>
        </DialogHeader>

        {step === 'suggestions' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {SUGGESTED_FOLDERS.map((suggestion) => (
                <Button
                  key={suggestion.name}
                  variant="outline"
                  className="h-auto p-4 flex flex-col items-center gap-2 text-left"
                  onClick={() => handleSuggestionSelect(suggestion)}
                >
                  <span className="text-2xl">{suggestion.icon}</span>
                  <div>
                    <p className="font-medium text-sm">{suggestion.displayName}</p>
                    <p className="text-xs text-muted-foreground">{suggestion.name}</p>
                  </div>
                </Button>
              ))}
            </div>
            
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep('input')}>
                Criar Personalizada
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name Input */}
            <div className="space-y-2">
              <Label htmlFor="folder-name" className="flex items-center gap-2">
                Nome da Pasta
                {previewName && (
                  <Badge variant="outline" className="text-xs">
                    {previewName}
                  </Badge>
                )}
              </Label>
              <Input
                id="folder-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="ex: eventos, natal, formatura"
                className={errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}
              />
              {errors.name && (
                <div className="flex items-center gap-1 text-sm text-red-600">
                  <AlertCircle className="h-3 w-3" />
                  {errors.name}
                </div>
              )}
              {!errors.name && formData.name && (
                <div className="flex items-center gap-1 text-sm text-green-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Nome válido
                </div>
              )}
            </div>

            {/* Display Name Input */}
            <div className="space-y-2">
              <Label htmlFor="folder-display-name">Nome de Exibição</Label>
              <Input
                id="folder-display-name"
                value={formData.displayName}
                onChange={(e) => handleInputChange('displayName', e.target.value)}
                placeholder="ex: Músicas de Eventos, Cerimônia de Natal"
              />
              <p className="text-xs text-muted-foreground">
                Nome que aparecerá na interface (opcional, será preenchido automaticamente)
              </p>
            </div>

            {/* Preview */}
            {previewName && formData.displayName && (
              <Alert>
                <Folder className="h-4 w-4" />
                <AlertDescription>
                  <strong>Preview:</strong> A pasta "{formData.displayName}" será criada como "{previewName}"
                </AlertDescription>
              </Alert>
            )}

            {/* Suggestions Hint */}
            <Alert>
              <Lightbulb className="h-4 w-4" />
              <AlertDescription>
                <strong>Dica:</strong> Use nomes descritivos como "natal", "formatura" ou "eventos" para facilitar a organização.
              </AlertDescription>
            </Alert>

            {/* Actions */}
            <div className="flex justify-between gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setStep('suggestions')}
              >
                Ver Sugestões
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={!isValid || isSubmitting}
                  className="min-w-[100px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    <>
                      <FolderPlus className="h-4 w-4 mr-2" />
                      Criar Pasta
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}