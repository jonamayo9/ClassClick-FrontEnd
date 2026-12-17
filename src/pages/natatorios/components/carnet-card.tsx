import { QRCodeSVG } from 'qrcode.react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { imgUrl } from '@/lib/media'
import { cn } from '@/lib/utils'
import type { NatatoriosCarnet } from '@/types/natatorios'
import { CreditCard, Nfc, QrCode, UserCheck, UserX } from 'lucide-react'

interface NatatoriosCarnetCardProps {
  carnet?: NatatoriosCarnet | null
  loading?: boolean
  error?: string | null
  className?: string
  compact?: boolean
}

const METHOD_BADGE: Record<string, { label: string; className: string }> = {
  Qr: { label: 'QR', className: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300' },
  Nfc: { label: 'NFC', className: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
  Manual: { label: 'Manual', className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  Disabled: { label: 'Deshabilitado', className: 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'NA'
}

export function NatatoriosCarnetCard({ carnet, loading, error, className, compact }: NatatoriosCarnetCardProps) {
  if (loading) {
    return (
      <Card className={cn('flex min-h-[320px] items-center justify-center', className)}>
        <Spinner />
      </Card>
    )
  }

  if (error) {
    return (
      <Card className={cn('flex min-h-[240px] items-center justify-center p-5 text-center text-sm text-slate-500', className)}>
        {error}
      </Card>
    )
  }

  if (!carnet) {
    return (
      <Card className={cn('flex min-h-[240px] items-center justify-center p-5 text-center text-sm text-slate-500', className)}>
        No hay datos del carnet.
      </Card>
    )
  }

  const badge = METHOD_BADGE[carnet.attendanceMethod] ?? METHOD_BADGE.Disabled
  const photo = imgUrl(carnet.photoUrl)
  const logo = imgUrl(carnet.companyLogoUrl)

  return (
    <div data-testid="natatorios-carnet" className={cn('mx-auto w-full max-w-sm overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_rgba(15,23,42,0.16)] ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700', className)}>
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B2340] via-[#0F3055] to-[#123A63] px-6 pb-14 pt-6 text-white">
        <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/5 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-md">
            {logo ? <img src={logo} alt="" className="h-full w-full rounded-lg object-cover" /> : (
              <span className="text-base font-bold text-slate-900">{carnet.companyName.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold">{carnet.companyName}</p>
            <p className="text-[11px] text-slate-400">Carnet digital de socio</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-10 flex justify-center">
        <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-200 shadow-lg dark:border-slate-900 dark:bg-slate-700">
          {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : (
            <span className="text-lg font-bold text-slate-600 dark:text-slate-100">{initials(carnet.fullName)}</span>
          )}
        </div>
      </div>

      <div className="border-b border-slate-100 px-6 pb-4 pt-3 text-center dark:border-slate-800">
        <h3 className="text-lg font-black text-slate-900 dark:text-white">{carnet.fullName}</h3>
        <p className="text-sm text-slate-500">DNI {carnet.dni}</p>
        <div className="mt-2 flex justify-center">
          <Badge className={badge.className}>{badge.label}</Badge>
        </div>
      </div>

      <div className={cn('space-y-3 p-5', compact && 'p-4')}>
        {carnet.attendanceMethod === 'Qr' && carnet.qrToken ? (
          <>
            <div className="mx-auto w-fit rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
              <QRCodeSVG value={carnet.qrToken} size={compact ? 180 : 220} level="M" />
            </div>
            <p className="text-center text-[11px] text-slate-400">
              El QR se renueva automáticamente. No compartas una captura.
            </p>
          </>
        ) : carnet.attendanceMethod === 'Nfc' ? (
          <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-center dark:border-violet-900/50 dark:bg-violet-950/30">
            <Nfc className="mx-auto h-8 w-8 text-violet-600 dark:text-violet-300" />
            <p className="mt-2 text-sm font-bold text-violet-900 dark:text-violet-200">Asistencia por NFC</p>
            <p className="mt-1 text-xs leading-relaxed text-violet-800/80 dark:text-violet-300/80">
              {carnet.nfcInstructions ?? 'Acercá tu celular o tarjeta al lector compatible.'}
            </p>
          </div>
        ) : carnet.attendanceMethod === 'Manual' ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
            <UserCheck className="mx-auto h-8 w-8 text-amber-600 dark:text-amber-300" />
            <p className="mt-2 text-sm font-bold text-amber-900 dark:text-amber-200">Ingreso manual</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800/80 dark:text-amber-300/80">
              El equipo registra el ingreso desde Control de acceso.
            </p>
          </div>
        ) : carnet.attendanceMethod === 'Qr' ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
            <QrCode className="mx-auto h-8 w-8 text-amber-600 dark:text-amber-300" />
            <p className="mt-2 text-sm font-bold text-amber-900 dark:text-amber-200">QR sin credencial activa</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800/80 dark:text-amber-300/80">
              {carnet.methodMessage ?? 'Volvé a guardar el método QR para generar una credencial.'}
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-800/50">
            <UserX className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-200">Asistencia deshabilitada</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Un administrador debe habilitar un método para este socio.
            </p>
          </div>
        )}

        {carnet.methodMessage && !(carnet.attendanceMethod === 'Qr' && carnet.qrToken) && (
          <p className="text-center text-[11px] leading-relaxed text-slate-500">{carnet.methodMessage}</p>
        )}

        {carnet.status !== 'Active' && (
          <p className="rounded-xl bg-rose-50 p-2 text-center text-[11px] font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
            El socio está {carnet.status === 'Suspended' ? 'suspendido' : 'inactivo'}. El carnet no habilita el ingreso.
          </p>
        )}
      </div>

      <div className="flex items-center justify-center gap-1 border-t border-slate-100 py-3 text-[10px] text-slate-400 dark:border-slate-800">
        <CreditCard className="h-3 w-3" /> Identificación de socio · ClassClick
      </div>
    </div>
  )
}
