import Form from "next/form";
import { ChevronDown, MapPin, Search, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { sports } from "@/lib/sports";

/**
 * Search widget. A plain GET form to /facilities (via next/form, so it
 * navigates client-side without any custom JS). /facilities reads ?sport=
 * and opens pre-filtered.
 */
export function SearchPanel() {
  return (
    <section aria-labelledby="search-heading" className="pt-10 pb-16">
      <div className="mx-auto mb-6 max-w-2xl text-center">
        <h2
          id="search-heading"
          className="font-display text-4xl tracking-wide sm:text-5xl"
        >
          Your next game <span className="text-muted-foreground/60">starts here.</span>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Find a court in a few taps, no phone calls needed.
        </p>
      </div>

      <Form
        action="/facilities"
        className="mx-auto flex max-w-4xl flex-col items-stretch gap-3 rounded-xl border bg-card p-3 shadow-sm md:flex-row md:items-center"
      >
        <div className="flex flex-1 items-center gap-3 rounded-lg bg-background px-4 py-2.5">
          <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
          <div className="flex-1">
            <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">
              City
            </span>
            <span className="block text-base font-semibold sm:text-sm">Islamabad, Pakistan</span>
          </div>
        </div>

        <label className="relative flex flex-1 items-center gap-3 rounded-lg bg-background px-4 py-2.5 focus-within:ring-3 focus-within:ring-ring/30">
          <Trophy className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="flex-1">
            <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">
              Sport
            </span>
            <select
              name="sport"
              defaultValue=""
              className="w-full cursor-pointer appearance-none bg-transparent pr-6 text-base font-semibold outline-none sm:text-sm"
            >
              <option value="">All Sports</option>
              {sports.map((sport) => (
                <option key={sport.slug} value={sport.code}>
                  {sport.name}
                </option>
              ))}
            </select>
          </span>
          <ChevronDown
            className="pointer-events-none absolute right-4 size-4 text-muted-foreground"
            aria-hidden
          />
        </label>

        <Button type="submit" variant="dark" size="lg" className="md:h-[3.75rem] md:px-8">
          <Search aria-hidden />
          Find Facilities
        </Button>
      </Form>
    </section>
  );
}
