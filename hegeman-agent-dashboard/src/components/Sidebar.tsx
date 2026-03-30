'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  CheckSquare,
  Activity,
  ListTodo,
  FileText,
  ChevronRight,
  HardHat,
  Bot,
  Briefcase,
  BarChart2,
  Map,
} from 'lucide-react'
import clsx from 'clsx'

const nav = [
  { href: '/', label: 'Overzicht', icon: LayoutDashboard },
  { href: '/approvals', label: 'Goedkeuringen', icon: CheckSquare, badge: true },
  { href: '/vacancies', label: 'Vacatures', icon: Briefcase },
  { href: '/analytics', label: 'Analytics', icon: BarChart2 },
  { href: '/activity', label: 'Agent activiteit', icon: Activity },
  { href: '/tasks', label: 'Mijn taken', icon: ListTodo },
  { href: '/content', label: 'Content bibliotheek', icon: FileText },
  { href: '/roadmap', label: 'Roadmap', icon: Map },
]

const agentsNav = [
  { href: '/agents/intake', label: 'Intake' },
  { href: '/agents/communication', label: 'Communicatie' },
  { href: '/agents/sourcing', label: 'Sourcing' },
  { href: '/agents/marketing', label: 'Marketing' },
  { href: '/agents/hm-update', label: 'HM Updates' },
  { href: '/agents/agency', label: 'Bureaus' },
  { href: '/agents/insights', label: 'Insights' },
  { href: '/agents/rediscovery', label: 'Herontdekking' },
]

interface SidebarProps {
  pendingCount?: number
}

export default function Sidebar({ pendingCount = 0 }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 w-60 flex flex-col z-20" style={{ backgroundColor: '#111827' }}>
      {/* Hegeman branding */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl font-black text-white text-sm select-none"
            style={{ backgroundColor: '#e8520a' }}
          >
            H
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Hegeman</p>
            <p className="text-xs text-white/40 leading-tight">Recruitment Agents</p>
          </div>
        </div>
        {/* Recruiter badge */}
        <div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
          <div className="h-6 w-6 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            D
          </div>
          <div>
            <p className="text-xs font-medium text-white/80">Daan Teijema</p>
            <p className="text-xs text-white/40">Recruiter</p>
          </div>
          <div className="ml-auto h-1.5 w-1.5 rounded-full bg-green-400" title="Online" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon, badge }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'text-white shadow-lg'
                  : 'text-white/50 hover:bg-white/5 hover:text-white/80'
              )}
              style={active ? { backgroundColor: '#e8520a' } : {}}
            >
              <Icon size={16} />
              <span className="flex-1">{label}</span>
              {badge && pendingCount > 0 && (
                <span className={clsx(
                  'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold',
                  active ? 'bg-white text-orange-600' : 'bg-orange-500 text-white'
                )}>
                  {pendingCount}
                </span>
              )}
              {active && !badge && <ChevronRight size={12} className="opacity-50" />}
            </Link>
          )
        })}

        {/* Agents section */}
        <div className="pt-3 mt-1">
          <Link
            href="/agents"
            className={clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
              pathname === '/agents'
                ? 'text-white shadow-lg'
                : 'text-white/50 hover:bg-white/5 hover:text-white/80'
            )}
            style={pathname === '/agents' ? { backgroundColor: '#e8520a' } : {}}
          >
            <Bot size={16} />
            <span className="flex-1">Agents</span>
            {pathname === '/agents' && <ChevronRight size={12} className="opacity-50" />}
          </Link>

          {/* Individual agent links — shown when on /agents/* */}
          {pathname.startsWith('/agents') && (
            <div className="mt-1 ml-2 pl-3 border-l border-white/10 space-y-0.5">
              {agentsNav.map(({ href, label }) => {
                const active = pathname === href
                return (
                  <Link
                    key={href}
                    href={href}
                    className={clsx(
                      'flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition-all',
                      active ? 'text-white' : 'text-white/40 hover:text-white/70'
                    )}
                    style={active ? { backgroundColor: 'rgba(232,82,10,0.3)' } : {}}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${active ? 'bg-orange-400' : 'bg-white/20'}`} />
                    {label}
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-2 text-white/30">
          <HardHat size={12} />
          <p className="text-xs">Hegeman Bouwbedrijven</p>
        </div>
        <p className="text-xs text-white/20 mt-0.5 pl-5">Agent Hub v1.0</p>
      </div>
    </aside>
  )
}
