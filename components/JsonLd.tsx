import { siteConfig, CONTACT_EMAIL, CONTACT_PHONE_SCHEMA, LANDING_FAQS, SHOWCASE_COURSES } from "@/config/site";

type JsonLdObject = Record<string, unknown>;

export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  const json = JSON.stringify(data).replace(/</g, "\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}

export function buildOrganizationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": `${siteConfig.mainSiteUrl}/#organization`,
    name: siteConfig.brandName,
    alternateName: [...siteConfig.alternateNames],
    url: siteConfig.mainSiteUrl,
    logo: `${siteConfig.url}/icon-logo-wellfind.png`,
    image: siteConfig.ogImage,
    description: siteConfig.description,
    email: CONTACT_EMAIL,
    telephone: CONTACT_PHONE_SCHEMA,
    sameAs: siteConfig.socialLinks.map((s) => s.url),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "student support",
      telephone: CONTACT_PHONE_SCHEMA,
      email: CONTACT_EMAIL,
      areaServed: "IN",
      availableLanguage: ["English", "Hindi"],
    },
  };
}

export function buildWebSiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: siteConfig.name,
    alternateName: [...siteConfig.alternateNames],
    url: siteConfig.url,
    inLanguage: "en-IN",
    publisher: { "@id": `${siteConfig.mainSiteUrl}/#organization` },
  };
}

export function buildCourseCatalogJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Wellfind Academic Online Courses",
    itemListElement: SHOWCASE_COURSES.map((course, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Course",
        name: course.title,
        description: course.description,
        provider: {
          "@type": "EducationalOrganization",
          name: siteConfig.brandName,
          url: siteConfig.url,
        },
      },
    })),
  };
}

export function buildFaqJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: LANDING_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}
