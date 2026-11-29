/**
 * The studio's identity, contact details and editorial content.
 * Edit this file to change any detail shown across the site.
 */
export const studioName = "Eden Interiors";

export const site = {
  studioName,
  name: studioName,
  descriptor: "Interior Architecture & Design",
  city: "Lagos",
  country: "Nigeria",
  founded: "2014",
  tagline: "Quiet, considered interiors for the way you actually live.",
  description:
    "Eden Interiors is an interior design studio in Lagos creating calm, enduring homes, hospitality spaces and workplaces.",
  phone: "+234 812 470 6612",
  phoneHref: "tel:+2348124706612",
  email: "hello@edeninteriors.com",
  emailHref: "mailto:hello@edeninteriors.com",
  address: {
    line1: "24 Cooper Road, Ikoyi",
    line2: "Lagos 101233",
    line3: "Nigeria",
  },
  hours: "Studio visits by appointment, Monday to Friday",
  /**
   * Home introduction figures. Placeholders until the studio's numbers are
   * confirmed: "XX" reads as masked digits that fill in like a counter when
   * the stat cards enter view. Swap real digits (e.g. "120") into `value` and
   * the same component counts up from zero instead.
   */
  stats: [
    { value: "[XX]", suffix: "+", label: "projects completed" },
    { value: "[XX]", label: "years of experience" },
  ],
  social: {
    instagram: "https://www.instagram.com/edeninteriors",
    pinterest: "https://www.pinterest.com/edeninteriors",
    linkedin: "https://www.linkedin.com/company/edeninteriors",
  },
  seo: {
    titleTemplate: `%s — ${studioName}`,
    defaultTitle: `${studioName} — Interior Architecture & Design, Lagos`,
  },
} as const;

// Footer copy. Kept here so the studio can edit wording and microcopy
// without touching components.
export const footer = {
  taglineLine1: "Considered spaces.",
  taglineLine2: "Lasting impressions.",
  newsletter: {
    copy: "Design notes, project reveals and quiet inspiration. Once a month. Never noise.",
    labels: { firstName: "First name", email: "Email address" },
    button: "Subscribe",
    success: "Thank you. You are on the list.",
    error: "Please enter a valid email address.",
    consentPrefix: "By subscribing you agree to our",
    consentLinkLabel: "Privacy Policy",
    consentHref: "/privacy",
    privacyHref: "/privacy",
    termsHref: "/terms",
  },
  hours: "Monday to Friday, 9am to 6pm",
  contactEmail: "hello@edeninteriors.com",
} as const;

export type Site = typeof site;
export const wordmark = studioName;
