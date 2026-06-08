'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const links = [
  { href: '/', label: 'Dashboard' },
  { href: '/apply', label: 'New Application' },
  { href: '/applications', label: 'History' },
  { href: '/profile', label: 'My Profile' },
]

export default function Navbar() {
  const pathname = usePathname()

  return (
    <nav className="border-b border-zinc-200 bg-white px-6 py-4">
      <div className="mx-auto max-w-5xl flex items-center justify-between">
        <Link href="/" className="font-semibold text-zinc-900 tracking-tight">
          JobAgent
        </Link>
        <div className="flex gap-6">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`text-sm font-medium transition-colors ${
                pathname === href
                  ? 'text-zinc-900'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  )
}
