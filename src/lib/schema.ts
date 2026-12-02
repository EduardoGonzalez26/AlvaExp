import {BRAND_ASSETS, OG_IMAGE_SIZE} from "@/content/brand";
import {teamContent} from "@/content/team";
import type {FaqItem, Locale} from "@/content/types";
import {absoluteUrl, SITE_URL} from "./site";

/**
 * Structured data for the public site.
 *
 * Every node uses a stable `@id` so the graph can be split across scripts
 * (site-wide Organization/WebSite in the layout, page nodes in each page)
 * without duplicating entities. Content mirrors what the pages actually say:
 * no invented addresses, ratings, clients or testimonials.
 */
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const SERVICE_ID = `${SITE_URL}/#business-expansion`;

/**
 * Team members published on the site (About and Home). Mirrors the JSON that
 * the admin panel edits, so hidden members never appear in structured data.
 */
const TEAM = teamContent.members
  .filter((member) => member.visible)
  .map((member) => member.name.en);

/**
 * Markets the site talks about. Schema.org Place/Country nodes are enough for
 * entity understanding; no postal address is claimed.
 */
const AREA_SERVED = [
  {"@type": "Place", name: "Latin America and the Caribbean"},
  ...[
    "Mexico",
    "Brazil",
    "Colombia",
    "Argentina",
    "Chile",
    "Peru",
    "Ecuador",
    "Uruguay",
    "Paraguay",
    "Bolivia",
    "Costa Rica",
    "Panama",
    "Dominican Republic",
    "Guatemala",
    "El Salvador",
    "Honduras",
    "Nicaragua"
  ].map((name) => ({"@type": "Country", name}))
];

/** Schema copy. Visible page copy stays in src/content; this only feeds JSON-LD. */
const COPY = {
  en: {
    organization:
      "Alva is a business expansion partner in Latin America. It validates market opportunities, builds market entry and leads local execution for companies expanding from the United States, Mexico and other markets.",
    website:
      "Alva · Business Expansion Partner in Latin America: validate, build and scale your business across the region.",
    serviceName: "Business expansion in Latin America",
    serviceType: "Business expansion and market entry consulting",
    serviceDescription:
      "Market entry strategy, market validation, go-to-market execution and on-the-ground leadership for companies expanding into Latin America.",
    serviceCatalog: "Latin America expansion services",
    services: [
      "Market entry strategy in Latin America",
      "Market and demand validation in Latin America",
      "Go-to-market execution in Latin America",
      "Channel development and local partners in Latin America",
      "Local operations and soft landing in Latin America",
      "US to Latin America business expansion"
    ],
    knowsAbout: [
      "Business expansion in Latin America",
      "Market entry strategy",
      "Market validation and demand validation",
      "Product market fit testing",
      "Commercial feasibility studies",
      "Go-to-market execution",
      "Channel development and distributors",
      "Local operations and soft landing",
      "Industrial, software, SaaS, retail and ecommerce expansion",
      "US to Mexico and Latin America expansion"
    ],
    homeLabel: "Home"
  },
  es: {
    organization:
      "Alva es un socio de expansión de negocios en América Latina. Valida oportunidades de mercado, construye la entrada al mercado y lidera la ejecución local de empresas que llegan desde Estados Unidos, México y otros mercados.",
    website:
      "Alva · Business Expansion Partner en América Latina: valida, construye y escala tu negocio en la región.",
    serviceName: "Expansión de negocios en América Latina",
    serviceType: "Consultoría de expansión comercial y entrada al mercado",
    serviceDescription:
      "Estrategia de entrada al mercado, validación de mercado, ejecución go-to-market y liderazgo local para empresas que se expanden en América Latina.",
    serviceCatalog: "Servicios de expansión en América Latina",
    services: [
      "Estrategia de entrada al mercado en América Latina",
      "Validación de mercado y de demanda en América Latina",
      "Ejecución go-to-market en América Latina",
      "Desarrollo de canales y socios locales en América Latina",
      "Operaciones locales y soft landing en América Latina",
      "Expansión de Estados Unidos a México y América Latina"
    ],
    knowsAbout: [
      "Expansión de negocios en América Latina",
      "Estrategia de entrada al mercado",
      "Validación de mercado y validación de demanda",
      "Prueba de encaje de producto",
      "Análisis de viabilidad comercial",
      "Ejecución go-to-market",
      "Desarrollo de canales y distribuidores",
      "Operaciones locales y soft landing",
      "Expansión de empresas industriales, software, SaaS, retail y ecommerce",
      "Expansión de Estados Unidos a México y América Latina"
    ],
    homeLabel: "Inicio"
  }
} as const;

function personNode(name: string): Record<string, unknown> {
  return {
    "@type": "Person",
    name,
    worksFor: {"@id": ORGANIZATION_ID}
  };
}

/** Site-wide graph: Organization + WebSite. Rendered once per page. */
export function buildSiteSchema(
  locale: Locale,
  contactUrl: string
): Record<string, unknown> {
  const copy = COPY[locale];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "Alva",
        alternateName: "Alva · Business Expansion Partner",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl(BRAND_ASSETS.icon512),
          width: 512,
          height: 512
        },
        image: absoluteUrl(BRAND_ASSETS.ogImage),
        description: copy.organization,
        slogan: "Validate · Build · Scale",
        employee: TEAM.map(personNode),
        knowsAbout: copy.knowsAbout,
        knowsLanguage: ["en", "es"],
        areaServed: AREA_SERVED,
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          availableLanguage: ["English", "Spanish"],
          url: contactUrl
        }
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: "Alva",
        description: copy.website,
        inLanguage: ["en", "es"],
        publisher: {"@id": ORGANIZATION_ID}
      }
    ]
  };
}

type PageSchemaInput = {
  locale: Locale;
  /** Canonical absolute URL of the page (same value as the metadata canonical). */
  url: string;
  /** Canonical absolute URL of the locale home, for breadcrumbs. */
  homeUrl: string;
  name: string;
  description: string;
  /** Omit on Home. Interior pages get a two-level BreadcrumbList. */
  breadcrumbName?: string;
  /** Page FAQ content becomes a FAQPage node. */
  faq?: readonly FaqItem[];
  /** Home carries the site's main Service node. */
  includeService?: boolean;
};

/** Page-level graph: WebPage + optional breadcrumbs, FAQ and Service. */
export function buildPageSchema({
  locale,
  url,
  homeUrl,
  name,
  description,
  breadcrumbName,
  faq,
  includeService = false
}: PageSchemaInput): Record<string, unknown> {
  const copy = COPY[locale];
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name,
      description,
      inLanguage: locale,
      isPartOf: {"@id": WEBSITE_ID},
      about: {"@id": ORGANIZATION_ID},
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: absoluteUrl(BRAND_ASSETS.ogImage),
        width: OG_IMAGE_SIZE.width,
        height: OG_IMAGE_SIZE.height
      }
    }
  ];

  if (breadcrumbName) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${url}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: copy.homeLabel,
          item: homeUrl
        },
        {
          "@type": "ListItem",
          position: 2,
          name: breadcrumbName,
          item: url
        }
      ]
    });
  }

  if (faq && faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {"@type": "Answer", text: item.answer}
      }))
    });
  }

  if (includeService) {
    graph.push({
      "@type": "Service",
      "@id": SERVICE_ID,
      name: copy.serviceName,
      serviceType: copy.serviceType,
      description: copy.serviceDescription,
      provider: {"@id": ORGANIZATION_ID},
      areaServed: AREA_SERVED,
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: copy.serviceCatalog,
        itemListElement: copy.services.map((serviceName) => ({
          "@type": "Offer",
          itemOffered: {"@type": "Service", name: serviceName}
        }))
      }
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph
  };
}
