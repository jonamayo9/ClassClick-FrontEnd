import { Link } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

export interface BreadcrumbItem {
  label: string
  to?: string
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Migas de pan" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
        <li>
          <Link
            to="/"
            className="inline-flex items-center gap-1 rounded transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg"
          >
            <Home className="h-3 w-3" aria-hidden="true" />
            Inicio
          </Link>
        </li>
        {items.map((item) => (
          <li key={`${item.label}-${item.to ?? 'current'}`} className="flex items-center gap-1.5">
            <ChevronRight className="h-3 w-3 text-slate-600" aria-hidden="true" />
            {item.to ? (
              <Link to={item.to} className="rounded transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-slate-300">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
