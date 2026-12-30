// The site's built-in content, in the shape the content dashboard edits (/admin).
// The public pages start from this and apply whatever was published from the dashboard on top of it,
// one whole section at a time. Shared by the browser (src/content.jsx) and the server (api/).

import { services, contact, faqs, projects } from "./data.js";

export const SECTION_KEYS = ["home", "services", "projects", "news", "contact"];

export const defaults = {
  home: {
    eyebrow: "Sudaf Engineering Consultancy · Misurata, Libya",
    eyebrowAr: "سدف للاستشارات الهندسية · مصراتة، ليبيا",
    heroTitle: "Engineering the infrastructure that moves Libya forward",
    heroTitleAr: "نُهندس البنية التحتية التي تدفع ليبيا إلى الأمام",
    heroText:
      "We deliver transport planning, traffic engineering, infrastructure design, and project documentation for public and private clients — built on international standards and advanced modeling tools.",
    heroTextAr:
      "نقدم خدمات تخطيط النقل وهندسة المرور وتصميم البنية التحتية وإعداد مستندات المشاريع للجهات العامة والخاصة، وفق المعايير الدولية وباستخدام أحدث أدوات النمذجة.",
    faqs,
  },
  services: { items: services },
  projects: { items: projects },
  // No news is built in: items appear only when written in the dashboard.
  news: { items: [] },
  contact: {
    phones: contact.phones,
    whatsapp: contact.whatsapp,
    email: contact.email,
    mapUrl: contact.mapUrl,
    address: "Tripoli Street, beside Jumhouria Bank, Misurata, Libya",
    addressAr: "ليبيا، مصراتة، شارع طرابلس، بجانب مصرف الجمهورية",
  },
};

// Published sections replace the built-in ones whole; anything not published stays as built in.
export function mergeContent(data) {
  const out = {};
  for (const k of SECTION_KEYS) {
    const v = data && data[k];
    out[k] = v && typeof v === "object" ? v : defaults[k];
  }
  return out;
}
