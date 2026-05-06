import { AboutSplit } from "@/components/home/about-split";
import { Contact } from "@/components/home/contact";
import { Easy } from "@/components/home/easy";
import { Hero } from "@/components/home/hero";
import { Services } from "@/components/home/services";
import { Testimonials } from "@/components/home/testimonials";
import { ShopTeaser } from "@/components/shop/shop-teaser";
import { SiteShell } from "@/components/site-shell";

export const revalidate = 120;

export default function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <AboutSplit />
      <Services />
      <Easy />
      <ShopTeaser />
      <Testimonials />
      <Contact />
    </SiteShell>
  );
}
