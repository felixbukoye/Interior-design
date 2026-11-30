import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";

/**
 * The project library. Every entry gets its own page, so a project is added
 * once here and appears in the menus, the project archive and its case study.
 *
 * The studio moved from Lagos to Montreal; every project below is a Canadian
 * one. The previous Lagos library is archived in `src/data/lagos-archive.ts`
 * so the studio can switch back at any time.
 */
export type Project = {
  slug: string;
  name: string;
  /** Must match one of the project categories in `navigation.ts`. */
  type: string;
  location: string;
  year: string;
  /** One line for cards and menus. */
  summary: string;
  /** The lede on the project's own page. */
  description: string;
  image: SiteImage;
};

export const projects: Project[] = [
  {
    slug: "mount-royal-residence",
    name: "Mount Royal Residence",
    type: "Homes",
    location: "Outremont, Montreal",
    year: "2024",
    summary: "Burnt velvet, bronze and low evening light.",
    description:
      "A family home built around a long, low sectional in burnt orange — panelled charcoal walls, a single bronze canvas and a ring of warm light holding the whole room together.",
    image: images.heroLounge,
  },
  {
    slug: "westmount-courtyard-house",
    name: "Westmount Courtyard House",
    type: "Homes",
    location: "Westmount, Montreal",
    year: "2023",
    summary: "Mustard velvet, espresso and slow evenings.",
    description:
      "A courtyard house replanned around the family room: a mustard modular sofa, a dark feature wall with ochre lacquered panels and a media wall built for slow evenings with the family.",
    image: images.projectIvoryLiving,
  },
  {
    slug: "golden-square-mile-penthouse",
    name: "Golden Square Mile Penthouse",
    type: "Apartments",
    location: "Golden Square Mile, Montreal",
    year: "2025",
    summary: "An evening penthouse in obsidian and brass.",
    description:
      "A penthouse turned inward for the evenings — near-black walls, a curved moss-velvet sofa beneath a sculptural halo chandelier and a slatted feature wall that catches every warm light.",
    image: images.projectLounge,
  },
  {
    slug: "old-montreal-apartment",
    name: "Old Montreal Apartment",
    type: "Apartments",
    location: "Old Montreal, Montreal",
    year: "2024",
    summary: "Sculptural white and marigold.",
    description:
      "A two-bedroom apartment for a young family: a white L-shaped sectional beneath a marigold geometric feature wall, dark timber floors and tall black-framed windows.",
    image: images.projectBedroom,
  },
  {
    slug: "saint-laurent-studio",
    name: "Saint-Laurent Studio",
    type: "Offices",
    location: "Saint-Laurent, Montreal",
    year: "2023",
    summary: "A workplace with a strong point of view.",
    description:
      "A workspace for a Montreal creative agency, planned around focus and hospitality — oxblood walls, a chrome arc lamp and a room that doubles as a gallery for new ideas.",
    image: images.projectStudio,
  },
  {
    slug: "mile-end-kitchen",
    name: "Mile End Kitchen",
    type: "Restaurants and Cafés",
    location: "Mile End, Montreal",
    year: "2025",
    summary: "Travertine, oak and morning sun.",
    description:
      "A twenty-four seat restaurant with a monolithic travertine counter, warm oak and lighting that flatters both the food and the guests at 8am and 8pm.",
    image: images.projectKitchen,
  },
  {
    slug: "old-port-hotel",
    name: "Old Port Hotel",
    type: "Hotels",
    location: "Old Port, Montreal",
    year: "2024",
    summary: "Twelve suites in amber and brass.",
    description:
      "A boutique stay of twelve suites: amber velvet seating, a cluster of perforated brass pendants and layered warm light, designed to feel like the guest is staying in a well-kept Montreal home.",
    image: images.projectBathroom,
  },
  {
    slug: "saint-paul-store",
    name: "Saint-Paul Store",
    type: "Retail",
    location: "Saint-Paul Street, Old Montreal",
    year: "2022",
    summary: "A showroom in deep colour that lets the product speak.",
    description:
      "A concept store laid out as a sequence of small rooms in charcoal and oxblood, with bespoke fixtures and lighting tuned so the product is the loudest thing in the space.",
    image: images.projectStudio,
  },
];

export const featuredProjects = projects.slice(0, 3);

export const projectByName = new Map(projects.map((project) => [project.name, project]));
