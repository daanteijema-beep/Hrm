import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/Sidebar'

export const metadata: Metadata = {
  title: 'Agent Hub — Hegeman',
  description: 'Recruitment agent dashboard',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>
        <Sidebar />
        <main className="ml-60 min-h-screen bg-slate-50">
          {children}
        </main>
      </body>
    </html>
  )
}
