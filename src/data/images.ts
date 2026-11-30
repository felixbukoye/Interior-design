/**
 * Every image on the site lives here, with intrinsic dimensions and alt text,
 * so photography can be swapped in one place without touching components.
 *
 * These are locally stored interior renders (supplied by the studio). The
 * hero is the one photograph kept from the original set; every other slot
 * uses the renders in this folder. To use your own:
 * drop a file into `public/images/`, point `src` at it, and update `width`,
 * `height` and `alt`.
 */

export type SiteImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export const images = {
  heroLounge: {
    src: "/images/hero-lounge.jpg",
    width: 2000,
    height: 1143,
    alt: "A dramatic burnt-orange velvet sectional in a deep charcoal lounge, under a glowing ring chandelier, with a bronze abstract canvas above",
  },
  projectIvoryLiving: {
    src: "/images/family-room.jpg",
    width: 2560,
    height: 1440,
    alt: "A sunlit family media room with a mustard modular sofa, a dark feature wall with ochre lacquered panels and globe floor lamps",
  },
  introDiningRoom: {
    src: "/images/folklore-lounge.jpg",
    width: 2560,
    height: 1435,
    alt: "A folk-art reading corner with a dark daybed, a burnt-orange lounge chair, a framed folk ornament and tall black bookshelves",
  },
  approachCurvedSofa: {
    src: "/images/approach-curved-sofa.jpg",
    width: 2114,
    height: 3072,
    alt: "A dark sculptural lounge with a curved black sofa, burnt-orange cushions, sheer curtains and an orange-striped woven rug",
  },
  projectKitchen: {
    src: "/images/vermilion-dusk-corner.jpg",
    width: 2200,
    height: 1556,
    alt: "A cinematic café corner in deep teal and vermilion, with a round pedestal table, two red chairs and a dome lamp before sunset-orange blinds",
  },
  projectBedroom: {
    src: "/images/white-yellow-sectional.jpg",
    width: 2400,
    height: 2400,
    alt: "A bright double-height living room with a white L-shaped sectional, a marigold geometric feature wall, a yellow armchair and black-framed windows",
  },
  projectBathroom: {
    src: "/images/amber-pendant-lounge.jpg",
    width: 2560,
    height: 1463,
    alt: "A luxe lounge with an amber velvet sectional and a cluster of perforated brass pendants between teal and golden walls",
  },
  projectStudio: {
    src: "/images/oxblood-living-room.jpg",
    width: 2560,
    height: 1440,
    alt: "An eclectic living room with a charcoal sofa, oxblood accent walls, a chrome arc lamp and a purple tufted armchair",
  },
  projectLounge: {
    src: "/images/obsidian-halo-lounge.jpg",
    width: 2048,
    height: 2048,
    alt: "A near-black lounge with a curved moss-velvet sofa beneath a sculptural multi-ring brass halo chandelier and a slatted feature wall",
  },
  ctaLovedSpace: {
    src: "/images/drawing-room-chandelier.jpg",
    width: 2200,
    height: 1650,
    alt: "A moody drawing room with two beige armchairs, a black chandelier and a tall window overlooking the water",
  },
  detailJoinery: {
    src: "/images/white-yellow-curtains.jpg",
    width: 2400,
    height: 2400,
    alt: "Hand-finished gold geometric wall sculpture against white plaster, beside tall marigold drapes",
  },
  detailLighting: {
    src: "/images/obsidian-halo-lounge.jpg",
    width: 2048,
    height: 2048,
    alt: "A sculptural multi-ring brass halo chandelier glowing above a curved moss-velvet sofa",
  },
  testimonialSageChair: {
    src: "/images/orange-salon.jpg",
    width: 2400,
    height: 1642,
    alt: "A burnt-orange sitting room with matching armchairs, a teal-blue floor and a charcoal fireplace",
  },
  testimonialOliveNook: {
    src: "/images/drawing-room-chandelier.jpg",
    width: 2200,
    height: 1650,
    alt: "A quiet drawing room with two beige armchairs in afternoon light beneath a black chandelier",
  },
  avatarAmaka: {
    src: "/images/reviewer-amaka.jpg",
    width: 1254,
    height: 1254,
    alt: "Portrait of Dr. Adaeze Okonkwo, Founder and Principal Architect at Onyz Studios",
  },
  avatarTunde: {
    src: "/images/reviewer-tunde.jpg",
    width: 1254,
    height: 1254,
    alt: "Portrait of Babatunde Almaroof, Managing Director and CEO of Meridian & Co.",
  },
  avatarNgozi: {
    src: "/images/reviewer-ngozi.jpg",
    width: 1254,
    height: 1254,
    alt: "Portrait of Chiamaka Oluwatobi Eze, Chief Operating Officer at Eko Atlantic Developments",
  },
  avatarSola: {
    src: "/images/reviewer-sola.jpg",
    width: 1254,
    height: 1254,
    alt: "Portrait of Adewale Balogun, Founder and CEO of Harbourline Hospitality Group",
  },
  journalWarmMinimal: {
    src: "/images/minimal-zen.jpg",
    width: 2400,
    height: 1593,
    alt: "A calm, minimal room in warm whites with a beige sofa, matching armchairs and a low table",
  },
  journalRenovationPlans: {
    src: "/images/curved-sofa-geometric-art.jpg",
    width: 2400,
    height: 1200,
    alt: "A dark sculptural living room with a curved white sofa, orange cushions and bold abstract art",
  },
  journalLightingLayers: {
    src: "/images/amber-pendant-lounge.jpg",
    width: 2560,
    height: 1463,
    alt: "Layered light from a cluster of perforated brass pendants at varied heights over an amber velvet sectional",
  },
  studioAvatar: {
    src: "/images/minimal-zen.jpg",
    width: 2400,
    height: 1593,
    alt: "The minimal zen-style living room with a beige sofa, armchairs and a low table",
  },
} as const satisfies Record<string, SiteImage>;

export type ImageKey = keyof typeof images;
