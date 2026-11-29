import type { Metadata } from "next";
import { site } from "@/data/site";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeIntro } from "@/components/home/HomeIntro";
import { HomeServices } from "@/components/home/HomeServices";
import { HomeProjects } from "@/components/home/HomeProjects";
import { HomeApproach } from "@/components/home/HomeApproach";
import { HomeTestimonials } from "@/components/home/HomeTestimonials";
import { HomeJournal } from "@/components/home/HomeJournal";
import { HomeFinalCta } from "@/components/home/HomeFinalCta";

export const metadata: Metadata = {
  title: "Interior Architecture & Design",
  description: site.description,
};

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeIntro />
      <HomeServices />
      <HomeProjects />
      <HomeApproach />
      <HomeTestimonials />
      <HomeJournal />
      <HomeFinalCta />
    </>
  );
}
