import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";

/**
 * Client testimonials, in slide order. The quotes and attributions come from
 * the section spec; each slide pairs them with its own photograph and avatar.
 * The portraits are mock ultrarealistic renders of fictional clients.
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
    name: "Dr. Adaeze Okonkwo",
    role: "Founder & Principal Architect, Onyz Studios",
    photo: images.testimonialSageChair,
    avatar: images.avatarAmaka,
  },
  {
    quote:
      "Professional, creative and completely stress-free. The final result exceeded every expectation.",
    name: "Babatunde Almaroof",
    role: "Managing Director & CEO, Meridian & Co.",
    photo: images.testimonialOliveNook,
    avatar: images.avatarTunde,
  },
  {
    quote:
      "From the first mood board to the final reveal, every decision felt intentional. Our apartment has never felt this calm.",
    name: "Chiamaka Oluwatobi Eze",
    role: "Chief Operating Officer, Eko Atlantic Developments",
    photo: images.approachCurvedSofa,
    avatar: images.avatarNgozi,
  },
  {
    quote:
      "They ran our renovation like a Swiss train — on time, on budget and without a single drama. We have recommended them twice since.",
    name: "Adewale Balogun",
    role: "Founder & CEO, Harbourline Hospitality Group",
    photo: images.projectStudio,
    avatar: images.avatarSola,
  },
];
