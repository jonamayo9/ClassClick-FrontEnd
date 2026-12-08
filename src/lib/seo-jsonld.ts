import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/content/site'
import type { BreadcrumbItem } from '@/components/landing/site/breadcrumbs'

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${SITE_URL}/` },
      ...items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 2,
        name: item.label,
        ...(item.to ? { item: `${SITE_URL}${item.to}` } : {}),
      })),
    ],
  }
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    legalName: 'Systems Dev Solutions',
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: 'soporte@classclick.com.ar',
        availableLanguage: ['es-AR'],
      },
    ],
  }
}

export function softwareApplicationJsonLd(input?: { description?: string; featureList?: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Education, sports, fitness and aquatic center management',
    operatingSystem: 'Web, Android',
    description:
      input?.description ??
      'Plataforma de gestión para instituciones deportivas, educativas, gimnasios y natatorios.',
    url: SITE_URL,
    inLanguage: 'es-AR',
    featureList: input?.featureList ?? [
      'Gestión de alumnos y socios',
      'Cursos, comisiones y actividades',
      'Asistencias',
      'Cuotas, pagos y comprobantes',
      'Mercado Pago con la cuenta de la institución',
      'Documentación y legajos',
      'Comunicaciones y notificaciones',
      'Reportes y exportaciones',
      'Carnet y credencial digital',
      'Control de acceso y credenciales digitales',
      'Web, PWA y aplicación Android',
    ],
    screenshot: DEFAULT_OG_IMAGE,
    offers: {
      '@type': 'Offer',
      description: 'Prueba guiada de 7 días, sin tarjeta para solicitarla.',
      availability: 'https://schema.org/InStock',
    },
  }
}

export function webPageJsonLd(input: {
  name: string
  description: string
  url: string
  type?: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'FAQPage'
  mainEntity?: Record<string, unknown>
}) {
  return {
    '@context': 'https://schema.org',
    '@type': input.type ?? 'WebPage',
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: 'es-AR',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: SITE_URL,
    },
    ...(input.mainEntity ? { mainEntity: input.mainEntity } : {}),
  }
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export function articleJsonLd(input: {
  headline: string
  description: string
  url: string
  datePublished: string
  dateModified: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.headline,
    description: input.description,
    url: input.url,
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    inLanguage: 'es-AR',
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/icons/icon-512.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': input.url,
    },
  }
}
