import {describe, expect, it} from "vitest";
import {teamContent} from "@/content/team";
import {buildPageSchema, buildSiteSchema} from "@/lib/schema";

type SchemaNode = Record<string, unknown>;

const HOME_URL = "https://example.com/";
const CONTACT_URL = "https://example.com/start-a-conversation/";

function graph(schema: Record<string, unknown>): SchemaNode[] {
  return schema["@graph"] as SchemaNode[];
}

function node(schema: Record<string, unknown>, type: string): SchemaNode {
  const found = graph(schema).find((entry) => entry["@type"] === type);

  if (!found) {
    throw new Error(`Missing ${type} node`);
  }

  return found;
}

describe("JSON-LD", () => {
  it("describes the organization and website once", () => {
    const schema = buildSiteSchema("es", CONTACT_URL);
    const organization = node(schema, "Organization");
    const website = node(schema, "WebSite");
    const employees = organization.employee as SchemaNode[];
    // Derive the expected published team from the content, not from a fixture:
    // hidden members must not reach structured data.
    const visibleNames = teamContent.members
      .filter((member) => member.visible)
      .map((member) => member.name.en);

    expect(organization.name).toBe("Alva");
    expect(organization.slogan).toBe("Validate · Build · Scale");
    expect(organization.knowsLanguage).toEqual(["en", "es"]);
    expect(employees).toHaveLength(visibleNames.length);
    expect(employees.map((employee) => employee.name)).toEqual(visibleNames);
    expect(organization.areaServed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({"@type": "Country", name: "Mexico"})
      ])
    );
    expect(organization.contactPoint).toMatchObject({
      "@type": "ContactPoint",
      url: CONTACT_URL
    });
    expect(website.publisher).toEqual({"@id": organization["@id"]});
    expect(website.inLanguage).toEqual(["en", "es"]);
  });

  it("marks the home page with its main service", () => {
    const schema = buildPageSchema({
      locale: "en",
      url: HOME_URL,
      homeUrl: HOME_URL,
      name: "Business Expansion in Latin America · Alva",
      description: "Test description.",
      includeService: true
    });
    const page = node(schema, "WebPage");
    const service = node(schema, "Service");

    expect(page.url).toBe(HOME_URL);
    expect(page.inLanguage).toBe("en");
    expect(service.provider).toEqual(page.about);
    expect(service.hasOfferCatalog).toMatchObject({"@type": "OfferCatalog"});
    expect(graph(schema).some((entry) => entry["@type"] === "BreadcrumbList")).toBe(false);
  });

  it("adds localized breadcrumbs to interior pages", () => {
    const pageUrl = "https://example.com/es/por-que-america-latina/";
    const schema = buildPageSchema({
      locale: "es",
      url: pageUrl,
      homeUrl: HOME_URL,
      name: "Cómo entrar al mercado de América Latina · Alva",
      description: "Test description.",
      breadcrumbName: "Por qué América Latina"
    });
    const breadcrumbs = node(schema, "BreadcrumbList");
    const items = breadcrumbs.itemListElement as SchemaNode[];

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      position: 1,
      name: "Inicio",
      item: HOME_URL
    });
    expect(items[1]).toMatchObject({
      position: 2,
      name: "Por qué América Latina",
      item: pageUrl
    });
  });

  it("turns FAQ content into FAQPage questions", () => {
    const schema = buildPageSchema({
      locale: "en",
      url: "https://example.com/how-we-work/",
      homeUrl: HOME_URL,
      name: "Market Validation & Go-to-Market Execution · Alva",
      description: "Test description.",
      breadcrumbName: "How We Work",
      faq: [
        {question: "Do we need a local team?", answer: "No. Alva leads it."},
        {question: "How long does it take?", answer: "It depends."}
      ]
    });
    const faq = node(schema, "FAQPage");
    const questions = faq.mainEntity as SchemaNode[];

    expect(questions).toHaveLength(2);
    expect(questions[0]).toMatchObject({
      "@type": "Question",
      name: "Do we need a local team?",
      acceptedAnswer: {"@type": "Answer", text: "No. Alva leads it."}
    });
  });
});
