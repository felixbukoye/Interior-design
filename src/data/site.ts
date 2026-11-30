/**
 * The studio's identity, contact details and editorial content.
 * Edit this file to change any detail shown across the site.
 */
export const studioName = "Eden Interiors";

export const site = {
  studioName,
  name: studioName,
  descriptor: "Interior Architecture & Design",
  city: "Montreal",
  country: "Canada",
  founded: "2014",
  tagline: "Quiet, considered interiors for the way you actually live.",
  description:
    "Eden Interiors is an interior design studio in Montreal creating calm, enduring homes, hospitality spaces and workplaces.",
  phone: "+1 514 555 0198",
  phoneHref: "tel:+15145550198",
  email: "hello@edeninteriors.com",
  emailHref: "mailto:hello@edeninteriors.com",
  address: {
    line1: "410 Rue de la Commune",
    line2: "Montreal QC H2Y 3T9",
    line3: "Canada",
  },
  hours: "Studio visits by appointment, Monday to Friday",
  stats: [
    { value: 200, suffix: "+", label: "projects completed" },
    { value: 20, label: "years of experience" },
  ],
  social: {
    instagram: "https://www.instagram.com/edeninteriors",
    pinterest: "https://www.pinterest.com/edeninteriors",
    linkedin: "https://www.linkedin.com/company/edeninteriors",
  },
  seo: {
    titleTemplate: `%s — ${studioName}`,
    defaultTitle: `${studioName} — Interior Architecture & Design, Montreal`,
  },
} as const;

// Footer copy. Kept here so the studio can edit wording and microcopy
// without touching components.
export const footer = {
  taglineLine1: "Subscribe to our",
  taglineLine2: "Newsletters.",
  newsletter: {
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
