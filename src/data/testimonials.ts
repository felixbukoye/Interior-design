import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";

/**
 * Client testimonials, in slide order. The quotes and attributions come from
 * the section spec; each slide pairs them with its own photograph and avatar.
 * The portraits are mock ultrarealistic renders of fictional clients.
 *
 * After the studio's move to Montreal, the client roster reflects corporate
 * individuals from Canada. The previous Lagos testimonials are archived in
 * `src/data/lagos-archive.ts` so the studio can switch back at any time.
 */
export type Testimonial = {
  quote: string;
  name: string;
  /** The city or company shown under the name. */
  role: string;
  photo: SiteImage;
  avatar: SiteImage;
};

export const testimonials: Testimonial[] = [
  {
    quote:
      "They understood what we wanted before we could explain it. Our home feels like us, only better.",
    name: "Dr. Elise Moreau",
    role: "Founder & Principal Architect, Atelier Nord — Montreal, QC",
    photo: images.testimonialSageChair,
    avatar: images.avatarAmaka,
  },
  {
    quote:
      "Professional, creative and completely stress-free. The final result exceeded every expectation.",
    name: "Sarah Whitfield",
    role: "Managing Director & CEO, Meridian & Co. — Toronto, ON",
    photo: images.testimonialOliveNook,
    avatar: images.avatarTunde,
  },
  {
    quote:
      "From the first mood board to the final reveal, every decision felt intentional. Our apartment has never felt this calm.",
    name: "Julien Gagnon",
    role: "Chief Operating Officer, Saint Lawrence Developments — Quebec City, QC",
    photo: images.approachCurvedSofa,
    avatar: images.avatarNgozi,
  },
  {
    quote:
      "They ran our renovation like a Swiss train — on time, on budget and without a single drama. We have recommended them twice since.",
    name: "Antoine Dubois",
    role: "Founder & CEO, Harbourline Hospitality Group — Montreal, QC",
    photo: images.projectStudio,
    avatar: images.avatarSola,
  },
];
