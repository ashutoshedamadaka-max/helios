import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, Briefcase, RefreshCw, BarChart3,
  AlertTriangle, List, BookOpen,
} from 'lucide-react'
import ClientApp from './pages/ClientApp'
import OpsConsole from './pages/OpsConsole'
import { TimeControl } from './components/TimeControl'
import { DemoScript } from './components/DemoScript'
import { useStore } from './store/useStore'

export type ClientView = 'dashboard' | 'portfolio' | 'sips' | 'report'
export type OpsView = 'exceptions' | 'orders' | 'ledger'

interface NavItem<T extends string> { id: T; label: string; icon: LucideIcon }

const clientNav: NavItem<ClientView>[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'sips', label: 'SIPs', icon: RefreshCw },
  { id: 'report', label: 'Report', icon: BarChart3 },
]

const opsNav: NavItem<OpsView>[] = [
  { id: 'exceptions', label: 'Exception Queue', icon: AlertTriangle },
  { id: 'orders', label: 'Orders', icon: List },
  { id: 'ledger', label: 'Ledger', icon: BookOpen },
]

export default function App() {
  const [section, setSection] = useState<'client' | 'ops'>('client')
  const [clientView, setClientView] = useState<ClientView>('dashboard')
  const [opsView, setOpsView] = useState<OpsView>('exceptions')
  const { user, currentDay } = useStore()

  const breadcrumb = section === 'client'
    ? `Client App › ${clientNav.find(n => n.id === clientView)?.label ?? ''}`
    : `Ops Console › ${opsNav.find(n => n.id === opsView)?.label ?? ''}`

  return (
    <div className="flex h-screen bg-[#0d0f17] text-white overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 bg-[#12141e] border-r border-gray-800 flex flex-col shrink-0">
        <div className="px-5 py-5 border-b border-gray-800 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-teal-500 flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-white">H</span>
          </div>
          <div>
            <span className="text-base font-bold text-white">Helios</span>
            <p className="text-[10px] text-gray-500 leading-none mt-0.5">Investment Platform</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-5 overflow-y-auto">
          <div>
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest px-2 mb-1.5">
              General
            </p>
            {clientNav.map(({ id, label, icon: Icon }) => {
              const active = section === 'client' && clientView === id
              return (
                <button
                  key={id}
                  onClick={() => { setSection('client'); setClientView(id) }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-teal-500/15 text-teal-400 font-medium'
                      : 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              )
            })}
          </div>

          <div>
            <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest px-2 mb-1.5">
              Operations
            </p>
            {opsNav.map(({ id, label, icon: Icon }) => {
              const active = section === 'ops' && opsView === id
              return (
                <button
                  key={id}
                  onClick={() => { setSection('ops'); setOpsView(id) }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-purple-500/15 text-purple-400 font-medium'
                      : 'text-gray-500 hover:text-gray-200 hover:bg-gray-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </button>
              )
            })}
          </div>
        </nav>

        <div className="px-4 py-4 border-t border-gray-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-teal-600 flex items-center justify-center text-sm font-bold shrink-0">
            {user.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user.tier}</p>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-[#12141e] border-b border-gray-800 px-6 py-3.5 flex items-center gap-4 shrink-0">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500">{breadcrumb}</p>
            <h2 className="text-lg font-semibold text-white mt-0.5 leading-tight">
              Welcome back, {user.name.split(' ')[0]}
            </h2>
          </div>
          <div className="bg-gray-800 text-sm text-gray-300 px-3 py-1.5 rounded-lg border border-gray-700">
            Day <span className="text-teal-400 font-bold ml-1">{currentDay}</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-16 scrollbar-thin">
          {section === 'client'
            ? <ClientApp view={clientView} />
            : <OpsConsole view={opsView} />
          }
        </main>
      </div>

      <TimeControl />
      <DemoScript />
    </div>
  )
}
