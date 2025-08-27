'use client'

import React, { useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { 
  UserIcon, 
  KeyIcon, 
  BellIcon, 
  ShieldCheckIcon, 
  LogOutIcon,
  SaveIcon,
  EyeIcon,
  EyeOffIcon
} from 'lucide-react'
import toast from 'react-hot-toast'

async function fetchUserProfile() {
  const response = await fetch('/api/user/profile')
  if (!response.ok) {
    throw new Error('Failed to fetch profile')
  }
  return response.json()
}

async function updateProfile(data: any) {
  const response = await fetch('/api/user/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!response.ok) {
    throw new Error('Failed to update profile')
  }
  return response.json()
}

async function changePassword(data: any) {
  const response = await fetch('/api/user/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to change password')
  }
  return response.json()
}

export default function SettingsPage() {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  
  const [activeTab, setActiveTab] = useState('profile')
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })

  // Profile form
  const [profileData, setProfileData] = useState({
    name: '',
    email: ''
  })

  // Password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  // Notifications settings
  const [notifications, setNotifications] = useState({
    emailTickets: true,
    emailLicense: true,
    emailBackup: false,
    emailBilling: true
  })

  const { data: profile, isLoading } = useQuery({
    queryKey: ['user-profile'],
    queryFn: fetchUserProfile
  })

  // Update form when profile data loads
  React.useEffect(() => {
    if (profile) {
      setProfileData({
        name: profile.name || '',
        email: profile.email || ''
      })
    }
  }, [profile])

  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      toast.success('Perfil atualizado com sucesso!')
    },
    onError: () => {
      toast.error('Erro ao atualizar perfil')
    }
  })

  const changePasswordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
      toast.success('Senha alterada com sucesso!')
    },
    onError: (error: any) => {
      toast.error(error.message)
    }
  })

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateProfileMutation.mutate(profileData)
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('As senhas não coincidem')
      return
    }

    if (passwordData.newPassword.length < 6) {
      toast.error('A nova senha deve ter pelo menos 6 caracteres')
      return
    }

    changePasswordMutation.mutate({
      currentPassword: passwordData.currentPassword,
      newPassword: passwordData.newPassword
    })
  }

  const handleSignOut = () => {
    signOut({ callbackUrl: '/auth/login' })
  }

  const tabs = [
    { id: 'profile', name: 'Perfil', icon: UserIcon },
    { id: 'security', name: 'Segurança', icon: ShieldCheckIcon },
    { id: 'notifications', name: 'Notificações', icon: BellIcon }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="mt-1 text-sm text-gray-500">
          Gerencie suas preferências e configurações da conta
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="card">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Informações Pessoais</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Atualize suas informações pessoais e de contato
                </p>
              </div>

              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label htmlFor="name" className="label">
                    Nome completo
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="label">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    className="input"
                    required
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Seu email é usado para login e notificações importantes
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={updateProfileMutation.isPending}
                    className="btn-primary flex items-center"
                  >
                    <SaveIcon className="h-4 w-4 mr-2" />
                    {updateProfileMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Account Management */}
          <div className="card">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Gerenciamento da Conta</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Ações relacionadas à sua conta
                </p>
              </div>

              <div className="border border-red-200 bg-red-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-red-800">Sair da Conta</h4>
                    <p className="mt-1 text-sm text-red-600">
                      Encerra sua sessão atual no painel
                    </p>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="btn-secondary text-red-600 border-red-300 hover:bg-red-50"
                  >
                    <LogOutIcon className="h-4 w-4 mr-2" />
                    Sair
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="card">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Alterar Senha</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Mantenha sua conta segura com uma senha forte
                </p>
              </div>

              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div>
                  <label htmlFor="currentPassword" className="label">
                    Senha atual
                  </label>
                  <div className="relative">
                    <input
                      id="currentPassword"
                      type={showPasswords.current ? 'text' : 'password'}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                      className="input pr-10"
                      required
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                    >
                      {showPasswords.current ? (
                        <EyeOffIcon className="h-5 w-5 text-gray-400" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="newPassword" className="label">
                    Nova senha
                  </label>
                  <div className="relative">
                    <input
                      id="newPassword"
                      type={showPasswords.new ? 'text' : 'password'}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                      className="input pr-10"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                    >
                      {showPasswords.new ? (
                        <EyeOffIcon className="h-5 w-5 text-gray-400" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="label">
                    Confirmar nova senha
                  </label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showPasswords.confirm ? 'text' : 'password'}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      className="input pr-10"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                    >
                      {showPasswords.confirm ? (
                        <EyeOffIcon className="h-5 w-5 text-gray-400" />
                      ) : (
                        <EyeIcon className="h-5 w-5 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={changePasswordMutation.isPending}
                    className="btn-primary flex items-center"
                  >
                    <KeyIcon className="h-4 w-4 mr-2" />
                    {changePasswordMutation.isPending ? 'Alterando...' : 'Alterar Senha'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          <div className="card">
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Preferências de Notificação</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Configure quando e como receber notificações por email
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { 
                    key: 'emailTickets', 
                    title: 'Chamados de Suporte',
                    description: 'Receber notificações sobre atualizações em seus chamados'
                  },
                  { 
                    key: 'emailLicense', 
                    title: 'Licenças',
                    description: 'Alertas sobre vencimento e ativação de licenças'
                  },
                  { 
                    key: 'emailBackup', 
                    title: 'Backups',
                    description: 'Notificações sobre status de backups na nuvem'
                  },
                  { 
                    key: 'emailBilling', 
                    title: 'Faturamento',
                    description: 'Avisos sobre pagamentos e faturas'
                  }
                ].map((item) => (
                  <div key={item.key} className="flex items-start">
                    <div className="flex items-center h-5">
                      <input
                        id={item.key}
                        type="checkbox"
                        checked={notifications[item.key as keyof typeof notifications]}
                        onChange={(e) => setNotifications(prev => ({ ...prev, [item.key]: e.target.checked }))}
                        className="h-4 w-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                    </div>
                    <div className="ml-3">
                      <label htmlFor={item.key} className="text-sm font-medium text-gray-900">
                        {item.title}
                      </label>
                      <p className="text-sm text-gray-500">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button className="btn-primary flex items-center">
                  <SaveIcon className="h-4 w-4 mr-2" />
                  Salvar Preferências
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}