import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface TemplateConfig {
  title: string
  subtitle?: string | null
  introText?: string | null
  footerText?: string | null
  primaryColor: string
  fontFamily: string
  baseFontSize: number
  showLogo: boolean
  logoDataUrl?: string | null
  showStudent: boolean
  showConcept: boolean
  showPaymentMethod: boolean
  showBreakdown: boolean
  showDate: boolean
  showFooter: boolean
  showInstitutionName: boolean
  showReceiptNumber: boolean
  headerAlignment: string
  logoPosition: string
  sectionOrder: string[]
}

interface TemplateVersion {
  id: string
  name: string
  version: number
  isCurrent: boolean
  createdAtUtc: string
  config: TemplateConfig
}

const DEFAULT_CONFIG: TemplateConfig = {
  title: 'Comprobante de pago',
  subtitle: 'Documento institucional',
  introText: '',
  footerText: 'Este comprobante no constituye factura fiscal.',
  primaryColor: '#2563EB',
  fontFamily: 'Arial',
  baseFontSize: 11,
  showLogo: true,
  logoDataUrl: '',
  showStudent: true,
  showConcept: true,
  showPaymentMethod: true,
  showBreakdown: true,
  showDate: true,
  showFooter: true,
  showInstitutionName: true,
  showReceiptNumber: true,
  headerAlignment: 'left',
  logoPosition: 'left',
  sectionOrder: ['student', 'concept', 'payment', 'breakdown'],
}

const VARIABLES = ['{{empresa}}', '{{alumno}}', '{{dni}}', '{{concepto}}', '{{medioPago}}', '{{capital}}', '{{mora}}', '{{total}}', '{{fecha}}', '{{numero}}']

function ComprobantesInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState('Comprobante institucional')
  const [config, setConfig] = useState<TemplateConfig>(DEFAULT_CONFIG)
  const [saving, setSaving] = useState(false)
  const [previewing, setPreviewing] = useState(false)

  const currentQuery = useQuery({
    queryKey: ['receipt-template-current', slug],
    queryFn: () => apiService.get<{ name: string; version: number; config: TemplateConfig }>(`/api/educativa/${slug}/receipt-templates/current`),
    enabled: !!slug,
  })
  const versionsQuery = useQuery({
    queryKey: ['receipt-template-versions', slug],
    queryFn: () => apiService.get<TemplateVersion[]>(`/api/educativa/${slug}/receipt-templates/versions`),
    enabled: !!slug,
  })

  useEffect(() => {
    const data = currentQuery.data
    if (!data) return
    setName(data.name ?? 'Comprobante institucional')
    const defined = Object.fromEntries(Object.entries({ ...DEFAULT_CONFIG, ...data.config }).filter(([, v]) => v !== undefined))
    setConfig({ ...DEFAULT_CONFIG, ...defined } as TemplateConfig)
  }, [currentQuery.data])

  const versions = versionsQuery.data ?? []

  function patch(partial: Partial<TemplateConfig>) {
    setConfig((prev) => ({ ...prev, ...partial }))
  }

  async function preview() {
    setPreviewing(true)
    try {
      const blob = await apiService.postBlob(`/api/educativa/${slug}/receipt-templates/preview`, { name, config })
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (err) {
      toast(getApiError(err) || 'No se pudo generar la vista previa.', 'error')
    } finally {
      setPreviewing(false)
    }
  }

  async function save() {
    setSaving(true)
    try {
      await apiService.post(`/api/educativa/${slug}/receipt-templates/versions`, { name, config })
      await qc.invalidateQueries({ queryKey: ['receipt-template-current', slug] })
      await qc.invalidateQueries({ queryKey: ['receipt-template-versions', slug] })
      toast('Nueva versión de plantilla guardada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo guardar la plantilla.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function loadVersion(v: TemplateVersion) {
    setName(v.name)
    setConfig({ ...DEFAULT_CONFIG, ...v.config })
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Diseñador de comprobantes</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Comprobante institucional versionado. No es un comprobante fiscal.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Plantilla</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Nombre
              <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Título
              <Input className="mt-1" value={config.title} onChange={(e) => patch({ title: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Subtítulo
              <Input className="mt-1" value={config.subtitle ?? ''} onChange={(e) => patch({ subtitle: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Color principal
              <div className="mt-1 flex gap-2">
                <input type="color" className="h-10 w-12 rounded border border-slate-300 dark:border-slate-700" value={config.primaryColor} onChange={(e) => patch({ primaryColor: e.target.value })} />
                <Input value={config.primaryColor} onChange={(e) => patch({ primaryColor: e.target.value })} />
              </div>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tipografía
              <Select className="mt-1" value={config.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value })}>
                <option value="Arial">Arial</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Courier New">Courier New</option>
                <option value="Helvetica">Helvetica</option>
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Tamaño base
              <Input className="mt-1" type="number" min={7} max={20} value={config.baseFontSize} onChange={(e) => patch({ baseFontSize: Number(e.target.value) })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Alineación del encabezado
              <Select className="mt-1" value={config.headerAlignment} onChange={(e) => patch({ headerAlignment: e.target.value })}>
                <option value="left">Izquierda</option>
                <option value="center">Centro</option>
                <option value="right">Derecha</option>
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Posición del logo
              <Select className="mt-1" value={config.logoPosition} onChange={(e) => patch({ logoPosition: e.target.value })}>
                <option value="left">Izquierda</option>
                <option value="right">Derecha</option>
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Logo (data URL)
              <Input className="mt-1" value={config.logoDataUrl ?? ''} onChange={(e) => patch({ logoDataUrl: e.target.value })} placeholder="data:image/png;base64,..." />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Texto introductorio
              <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={2} value={config.introText ?? ''} onChange={(e) => patch({ introText: e.target.value })} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">Pie de página
              <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={2} value={config.footerText ?? ''} onChange={(e) => patch({ footerText: e.target.value })} />
            </label>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {([
              ['showLogo', 'Mostrar logo'],
              ['showStudent', 'Mostrar alumno'],
              ['showConcept', 'Mostrar concepto'],
              ['showPaymentMethod', 'Mostrar medio de pago'],
              ['showBreakdown', 'Mostrar desglose'],
              ['showDate', 'Mostrar fecha'],
              ['showFooter', 'Mostrar pie'],
              ['showInstitutionName', 'Mostrar institución'],
              ['showReceiptNumber', 'Mostrar número'],
            ] as Array<[keyof TemplateConfig, string]>).map(([key, label]) => (
              <label key={String(key)} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={Boolean(config[key])} onChange={(e) => patch({ [key]: e.target.checked } as Partial<TemplateConfig>)} />
                {label}
              </label>
            ))}
          </div>

          <div className="mt-3 rounded-lg border border-slate-200 p-2 dark:border-slate-700">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Orden de secciones</p>
            <div className="mt-2 space-y-1">
              {config.sectionOrder.map((section, idx) => (
                <div key={section} className="flex items-center justify-between gap-2 text-sm">
                  <span>{({ student: 'Alumno', concept: 'Concepto', payment: 'Medio de pago', breakdown: 'Desglose' } as Record<string, string>)[section] ?? section}</span>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" disabled={idx === 0} onClick={() => {
                      const next = [...config.sectionOrder]
                      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                      patch({ sectionOrder: next })
                    }}>↑</Button>
                    <Button variant="outline" size="sm" disabled={idx === config.sectionOrder.length - 1} onClick={() => {
                      const next = [...config.sectionOrder]
                      ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                      patch({ sectionOrder: next })
                    }}>↓</Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-500 dark:bg-slate-800/60">
            Variables: {VARIABLES.join(' · ')}
          </div>

          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button variant="outline" loading={previewing} onClick={preview}>Vista previa PDF</Button>
            <Button loading={saving} onClick={save}>Guardar nueva versión</Button>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="font-black text-slate-800 dark:text-white">Versiones</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Los comprobantes emitidos conservan su versión original.</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {versions.length === 0 ? <p className="p-4 text-sm text-slate-500 dark:text-slate-400">Sin versiones guardadas.</p> : versions.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-2 p-3">
                <div>
                  <p className="text-sm font-bold">v{v.version} · {v.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(v.createdAtUtc).toLocaleString('es-AR')}</p>
                </div>
                <div className="flex items-center gap-2">
                  {v.isCurrent && <Badge variant="success">Actual</Badge>}
                  <Button variant="outline" size="sm" onClick={() => loadVersion(v)}>Cargar</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function EducativaComprobantesPage() {
  return <ToastProvider><ComprobantesInner /></ToastProvider>
}
