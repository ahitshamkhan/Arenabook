import { FeaturedFacilities } from "@/components/home/featured-facilities";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { SearchPanel } from "@/components/home/search-panel";
import { SportCategories } from "@/components/home/sport-categories";

// Converted from frontend/design/premium-sports-editorial-homepage.
export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8">
      <Hero />
      <SearchPanel />
      <SportCategories />
      <FeaturedFacilities />
      <HowItWorks />
    </div>
  );
}
