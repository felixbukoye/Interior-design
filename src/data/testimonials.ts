import { images } from "@/data/images";
import type { SiteImage } from "@/data/images";

/**
 * Client testimonials, in slide order. The quotes and attributions come from
 * the section spec; each slide pairs them with its own photograph and avatar.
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
    name: "Amaka Eze",
    role: "Ikoyi, Lagos",
    photo: images.testimonialSageChair,
    avatar: images.avatarAmaka,
  },
  {
    quote:
      "Professional, creative and completely stress-free. The final result exceeded every expectation.",
    name: "Tunde Alabi",
    role: "Studio Lattice",
    photo: images.testimonialOliveNook,
    avatar: images.avatarTunde,
  },
];
