import { Button } from '@/components/ui/button'
import { getApiError } from '@/lib/api'

interface NatatoriosQueryErrorProps {
  error: unknown
  fallback: string
  onRetry?: () => void
}

export function NatatoriosQueryError({ error, fallback, onRetry }: NatatoriosQueryErrorProps) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/30">
      <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
        {getApiError(error) || fallback}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}
