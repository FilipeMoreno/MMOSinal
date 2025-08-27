'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { 
  Home as HomeIcon, 
  Users as UsersIcon, 
  Key as KeyIcon, 
  Cloud as CloudIcon, 
  Ticket as TicketIcon, 
  CreditCard as CreditCardIcon, 
  Settings as SettingsIcon,
  BarChart3 as BarChart3Icon,
  ShieldCheck as ShieldCheckIcon,
  LogOut,
  Menu,
  X,
  Bell
} from 'lucide-react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: HomeIcon },
  { name: 'Usuários', href: '/admin/users', icon: UsersIcon },
  { name: 'Licenças', href: '/admin/licenses', icon: KeyIcon },
  { name: 'Backups na Nuvem', href: '/admin/backups', icon: CloudIcon },
  { name: 'Chamados', href: '/admin/tickets', icon: TicketIcon },
  { name: 'Pagamentos', href: '/admin/payments', icon: CreditCardIcon },
  { name: 'Relatórios', href: '/admin/reports', icon: BarChart3Icon },
  { name: 'Segurança', href: '/admin/security', icon: ShieldCheckIcon },
  { name: 'Configurações', href: '/admin/settings', icon: SettingsIcon },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  useEffect(() => {
    if (status === 'loading') return
    
    if (!session) {
      router.push('/auth/login')
    } else if (session.user.role !== 'ADMIN') {
      router.push('/dashboard')
    }
  }, [session, status, router])

  if (status === 'loading' || !session || session.user.role !== 'ADMIN') {
    return <div>Carregando...</div>
  }

  return (
    <div className="h-screen flex overflow-hidden bg-gray-100">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 flex z-40 md:hidden ${sidebarOpen ? '' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white">
          <div className="absolute top-0 right-0 -mr-12 pt-2">
            <button
              className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>
          <AdminSidebar collapsed={false} />
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className={`hidden md:flex md:flex-shrink-0 ${sidebarCollapsed ? 'w-20' : 'w-64'} transition-all duration-300`}>
        <div className="flex flex-col w-full">
          <AdminSidebar collapsed={sidebarCollapsed} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-col w-0 flex-1 overflow-hidden">
        {/* Top header */}
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white shadow">
          <button
            className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex-1 px-4 flex justify-between">
            <div className="flex-1 flex">
              <div className="w-full flex md:ml-0">
                <div className="relative w-full text-gray-400 focus-within:text-gray-600">
                  <div className="flex items-center h-16">
                    {/* Desktop sidebar toggle */}
                    <button
                      className="hidden md:flex mr-4 p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
                      onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                    >
                      <Menu className="h-5 w-5" />
                    </button>
                    <h1 className="text-lg font-semibold text-gray-900">
                      Painel Administrativo
                    </h1>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="ml-4 flex items-center md:ml-6">
              {/* Notifications */}
              <button className="bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                <Bell className="h-6 w-6" />
              </button>

              {/* User menu */}
              <div className="ml-3 relative">
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-700">
                      {session.user.name}
                    </p>
                    <p className="text-xs text-gray-500">Administrador</p>
                  </div>
                  <button
                    onClick={() => signOut()}
                    className="bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 relative overflow-y-auto focus:outline-none">
          <div className="py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

function AdminSidebar({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex flex-col h-0 flex-1 border-r border-gray-200 bg-white">
      <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto">
        <div className={`flex items-center flex-shrink-0 px-4 ${collapsed ? 'justify-center' : ''}`}>
          <div className="flex items-center">
            <div className="h-8 w-8 bg-danger-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">AD</span>
            </div>
            {!collapsed && (
              <span className="ml-2 text-xl font-bold text-gray-900">Admin Panel</span>
            )}
          </div>
        </div>
        
        <nav className="mt-5 flex-1 px-2 space-y-1">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`text-gray-600 hover:bg-gray-50 hover:text-gray-900 group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                collapsed ? 'justify-center' : ''
              }`}
              title={collapsed ? item.name : ''}
            >
              <item.icon className={`text-gray-400 group-hover:text-gray-500 flex-shrink-0 h-6 w-6 ${
                collapsed ? '' : 'mr-3'
              }`} />
              {!collapsed && item.name}
            </Link>
          ))}
        </nav>

      </div>
    </div>
  )
}