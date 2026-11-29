import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";

/**
 * Journal teasers, in the order the home section shows them: one lead story
 * and two stacked rows. Titles and categories come from the section spec.
 */
export type JournalPost = {
  title: string;
  category: string;
  image: SiteImage;
};

export const journalPosts: JournalPost[] = [
  {
    title: "Five Ways to Bring Warmth into a Minimalist Space",
    category: "Inspiration",
    image: images.journalWarmMinimal,
  },
  {
    title: "How to Plan a Renovation Budget Without Surprises",
    category: "Guides",
    image: images.journalRenovationPlans,
  },
  {
    title: "Lighting 101: Layering Light for Every Room",
    category: "Guides",
    image: images.journalLightingLayers,
  },
];
