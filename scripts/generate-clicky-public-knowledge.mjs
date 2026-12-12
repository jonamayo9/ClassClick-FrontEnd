/**
 * Genera el catálogo público de conocimiento de Clicky a partir de
 * src/content/verticals.ts, que es la fuente aprobada del contenido comercial.
 *
 * - No inventa datos: usa tagline, descripciones, problemas, beneficios,
 *   funcionalidades, flujos, portales y FAQ ya publicados en la landing.
 * - No incluye precios numéricos ni condiciones comerciales.
 * - Genera claves idempotentes (FeatureKey + Vertical + Audience).
 *
 * Uso:
 *   node scripts/generate-clicky-public-knowledge.mjs
 *   node scripts/generate-clicky-public-knowledge.mjs --check
 */
import { build } from 'esbuild'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const backendSeedDir = path.resolve(
  root,
  '..',
  'ClassClick-Backend',
  'ClassClick.Api',
  'Seed',
  'Assistant',
)
const outputFile = path.join(backendSeedDir, 'assistant-knowledge.public.seed.json')
const bundleFile = path.join(import.meta.dirname, '.verticals.bundle.mjs')
const checkOnly = process.argv.includes('--check')

const VERTICAL_ENUM = {
  deportiva: 'Deportiva',
  educativa: 'Educativa',
  fitness: 'Fitness',
  natatorios: 'Natatorios',
}

const MAX_ANSWER = 3900

function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

function clamp(text) {
  const value = String(text || '').trim()
  return value.length <= MAX_ANSWER ? value : `${value.slice(0, MAX_ANSWER - 1)}…`
}

function list(items, fallback = '') {
  const values = (items || []).filter(Boolean)
  return values.length ? values.map((x) => `- ${x}`).join('\n') : fallback
}

function featureAnswer(verticalName, feature) {
  const parts = [feature.description]
  if (feature.tags?.length) parts.push(`Incluye: ${feature.tags.join(', ')}.`)
  if (feature.status === 'consultar') {
    parts.push('La disponibilidad exacta se confirma con la institución durante la implementación.')
  }
  parts.push(`Forma parte de ClassClick ${verticalName}.`)
  return clamp(parts.join('\n\n'))
}

function faqAnswer(faq) {
  return clamp(faq.answer)
}

function flowAnswer(verticalName, flow) {
  const steps = (flow.steps || [])
    .map((step, index) => `${index + 1}. ${step.title}: ${step.description}`)
    .join('\n')
  return clamp(`${flow.description}\n\n${steps}\n\nEste circuito forma parte de ClassClick ${verticalName}.`)
}

function panoramaAnswer(vertical) {
  const problems = list(vertical.problems?.map((p) => `${p.title}: ${p.description}`))
  const benefits = list(vertical.benefits?.map((b) => `${b.title}: ${b.description}`))
  const portals = list(vertical.portals?.map((p) => `${p.title}: ${p.description}`))
  return clamp(
    `${vertical.heroDescription}\n\n` +
      `Problemas que ayuda a resolver:\n${problems}\n\n` +
      `Beneficios:\n${benefits}` +
      (portals ? `\n\nPortales:\n${portals}` : ''),
  )
}

function article({ featureKey, vertical, title, question, answer, keywords, actionType = 'overview', category = 'platform', priority = 60 }) {
  return {
    domain: 'general',
    featureKey,
    actionType,
    category,
    vertical: vertical || null,
    audience: 'Public',
    title,
    question,
    answer: clamp(answer),
    routePath: vertical ? `/${vertical.toLowerCase()}` : '/',
    requiredModules: [],
    requiredPermissions: [],
    keywords,
    sourceFiles: ['ClassClick-FrontEnd/src/content/verticals.ts'],
    status: 'Published',
    isActive: true,
    priority,
  }
}

const result = await build({
  entryPoints: [path.join(root, 'src', 'content', 'verticals.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  alias: { 'lucide-react': path.join(import.meta.dirname, 'clicky-public-knowledge', 'lucide-stub.mjs') },
  logLevel: 'silent',
})

await writeFile(bundleFile, result.outputFiles[0].text, 'utf8')
const mod = await import(`${pathToFileURL(bundleFile).href}?v=${Date.now()}`)
const { verticals, verticalList, comparisonRows } = mod

if (!verticals || !verticalList?.length) {
  throw new Error('No se pudo cargar verticals.ts')
}

const articles = []
const seen = new Set()

function push(articleItem) {
  const key = `${articleItem.featureKey}|${articleItem.vertical || ''}|${articleItem.audience}`
  if (seen.has(key)) return
  seen.add(key)
  articles.push(articleItem)
}

for (const slug of Object.keys(VERTICAL_ENUM)) {
  const vertical = verticals[slug]
  if (!vertical) continue
  const verticalEnum = VERTICAL_ENUM[slug]
  const name = vertical.name

  push(
    article({
      featureKey: `public.${slug}.panorama`,
      vertical: verticalEnum,
      title: `Problemas y beneficios de ${name}`,
      question: `¿Qué problemas resuelve ${name} y qué beneficios tiene?`,
      answer: panoramaAnswer(vertical),
      keywords: [
        name, vertical.tagline, vertical.shortName,
        'problemas', 'beneficios', 'para qué sirve', 'me sirve',
        ...(vertical.problems || []).map((p) => p.title),
      ].join(', '),
      priority: 55,
    }),
  )

  const featureSlugs = new Set()
  for (const feature of vertical.features || []) {
    let featureSlug = slugify(feature.title)
    if (featureSlugs.has(featureSlug)) featureSlug = `${featureSlug}-${featureSlugs.size + 1}`
    featureSlugs.add(featureSlug)

    push(
      article({
        featureKey: `public.${slug}.feature.${featureSlug}`,
        vertical: verticalEnum,
        title: `${feature.title} en ${name}`,
        question: `¿Cómo funciona ${feature.title} en ${name}?`,
        answer: featureAnswer(vertical.shortName, feature),
        keywords: [
          feature.title, name, vertical.tagline,
          ...(feature.tags || []),
          'funcionalidad', 'módulo', 'cómo funciona',
        ].join(', '),
        actionType: 'how_to',
        category: 'platform',
        priority: 62,
      }),
    )
  }

  ;(vertical.flows || []).forEach((flow, index) => {
    push(
      article({
        featureKey: `public.${slug}.flow.${index + 1}`,
        vertical: verticalEnum,
        title: `${flow.title} en ${name}`,
        question: `¿Cómo es el circuito de ${flow.title.toLowerCase()} en ${name}?`,
        answer: flowAnswer(vertical.shortName, flow),
        keywords: [flow.title, name, 'circuito', 'paso a paso', 'flujo', ...(flow.steps || []).map((s) => s.title)].join(', '),
        actionType: 'how_to',
        priority: 60,
      }),
    )
  })

  ;(vertical.faqs || []).forEach((faq, index) => {
    push(
      article({
        featureKey: `public.${slug}.faq.${index + 1}`,
        vertical: verticalEnum,
        title: faq.question,
        question: faq.question,
        answer: faqAnswer(faq),
        keywords: [name, vertical.tagline, faq.question].join(', '),
        actionType: 'overview',
        priority: 66,
      }),
    )
  })
}

const comparison = (comparisonRows || [])
  .map((row) =>
    `${row.capability}: Deportiva=${row.deportiva}; Educativa=${row.educativa}; ` +
    `Fitness=${row.fitness}; Natatorios=${row.natatorios}`,
  )
  .join('\n')

push(
  article({
    featureKey: 'public.commercial.features',
    vertical: null,
    title: 'Funcionalidades de ClassClick por solución',
    question: '¿Qué funcionalidades tiene ClassClick?',
    answer: clamp(
      'ClassClick agrupa sus funcionalidades en cinco bloques: personas, actividades, finanzas, ' +
        'operación diaria y gestión.\n\n' +
        verticalList
          .map((v) => `${v.shortName}: ${(v.features || []).map((f) => f.title).join(', ')}.`)
          .join('\n'),
    ),
    keywords: 'funcionalidades, funciones, módulos, qué incluye, qué hace, prestaciones',
    priority: 71,
  }),
)

push(
  article({
    featureKey: 'public.commercial.how_it_works',
    vertical: null,
    title: 'Cómo funciona ClassClick',
    question: '¿Cómo funciona ClassClick?',
    answer: clamp(
      'El circuito general es: 1) cargás las personas (alumnos, socios o familias); ' +
        '2) organizás actividades, cursos o comisiones con horarios y cupos; ' +
        '3) generás cuotas y registrás pagos o comprobantes; ' +
        '4) tomás asistencias y controlás accesos; 5) consultás reportes y configuración.\n\n' +
        'Cada solución adapta ese circuito: Deportiva, Educativa, Fitness o Natatorios. ' +
        'La institución define qué módulos y permisos usa cada rol.',
    ),
    keywords: 'cómo funciona, circuito, flujo, sistema, plataforma, para qué sirve, cómo se usa',
    priority: 70,
  }),
)

push(
  article({
    featureKey: 'public.commercial.comparison',
    vertical: null,
    title: 'Diferencias entre Deportiva, Educativa, Fitness y Natatorios',
    question: '¿Qué diferencia hay entre las soluciones de ClassClick?',
    answer: clamp(
      'ClassClick tiene cuatro soluciones que comparten la base de personas, cuotas y asistencias, ' +
        'pero cambian sus reglas y pantallas:\n\n' +
        (comparison || list(verticalList.map((v) => `${v.shortName}: ${v.tagline}`))),
    ),
    keywords: 'diferencia, comparar, deportiva, educativa, fitness, natatorios, cuál me conviene, versus',
    priority: 70,
  }),
)

push(
  article({
    featureKey: 'public.commercial.audiences',
    vertical: null,
    title: '¿Para qué tipo de institución es ClassClick?',
    question: '¿ClassClick sirve para mi institución?',
    answer: clamp(
      list(verticalList.map((v) => {
        const extra = v.homeDescription && v.homeDescription !== v.tagline ? ` ${v.homeDescription}` : ''
        return `${v.shortName}: ${v.tagline}.${extra}`
      })) +
        '\n\nLa solución se elige según el tipo de institución y el alcance que necesite. ' +
        'Si administrás más de un tipo, se puede evaluar en una demo.',
    ),
    keywords: 'para quién es, sirve para, club, colegio, gimnasio, natatorio, escuela, academia',
    priority: 68,
  }),
)

push(
  article({
    featureKey: 'public.commercial.pricing_guidance',
    vertical: null,
    title: 'Cómo se cotiza ClassClick',
    question: '¿Cuánto cuesta ClassClick?',
    answer: clamp(
      'No hay un precio único publicado: la cotización depende de la solución, la cantidad de personas ' +
        'y los módulos que use la institución. Por eso se cierra con una demo o una propuesta. ' +
        'Clicky no inventa importes ni promociones; puede ayudarte a solicitar una cotización.',
    ),
    keywords: 'precio, precios, cuánto cuesta, cotización, presupuesto, contratar, plan',
    category: 'billing',
    priority: 72,
  }),
)

// Orden estable para que el archivo sea reproducible.
articles.sort((a, b) => a.featureKey.localeCompare(b.featureKey))

const json = `${JSON.stringify(articles, null, 2)}\n`

if (checkOnly) {
  const current = await readFile(outputFile, 'utf8').catch(() => '')
  if (current !== json) {
    console.error('El catálogo público está desactualizado. Ejecutá el script sin --check.')
    process.exit(1)
  }
  console.log(`Catálogo público OK (${articles.length} artículos).`)
  process.exit(0)
}

await mkdir(backendSeedDir, { recursive: true })
await writeFile(outputFile, json, 'utf8')

const byVertical = articles.reduce((acc, item) => {
  const key = item.vertical || 'global'
  acc[key] = (acc[key] || 0) + 1
  return acc
}, {})

console.log(`Generados ${articles.length} artículos públicos en ${outputFile}`)
console.log(byVertical)
