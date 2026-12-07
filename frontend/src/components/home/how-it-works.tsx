import Image from "next/image";

const steps = [
  {
    title: "Explore facilities",
    body: "Search verified arenas by sport and Islamabad sector, and compare courts and prices.",
  },
  {
    title: "Choose court & time",
    body: "Pick your court, then choose an open slot that suits you.",
  },
  {
    title: "Request booking",
    body: "Send your request and pay after you play. The venue confirms your booking.",
  },
];

/** "How It Works" lives on the homepage rather than in the main nav (Release 1). */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="scroll-mt-28 border-t py-16"
    >
      <div className="grid grid-cols-1 items-center gap-12 rounded-3xl border bg-card p-6 sm:p-12 lg:grid-cols-12 lg:p-16">
        <div className="lg:col-span-7">
          <p className="text-xs font-bold tracking-widest text-primary uppercase">
            Simple 3-step flow
          </p>
          <h2
            id="how-heading"
            className="mt-1 font-display text-5xl leading-[0.92] tracking-wide sm:text-6xl"
          >
            Find it. Book it. <span className="text-primary">Play.</span>
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            One place to find indoor sports venues across the capital, without
            back-and-forth phone calls.
          </p>

          <ol className="mt-10 space-y-8">
            {steps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-mint/60 font-display text-2xl text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-lg font-bold">{step.title}</h3>
                  <p className="mt-0.5 text-sm leading-normal text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-8 border-t pt-6 text-xs text-muted-foreground italic">
            Booking requests are confirmed once the venue approves them.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-[360px] overflow-hidden rounded-2xl border shadow-lg lg:h-[480px]">
            <Image
              src="/images/sports-complex.jpg"
              alt="Indoor sports complex with badminton and table tennis courts"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-transparent to-transparent" />
            <div className="absolute inset-x-6 bottom-6 flex items-center justify-between rounded-xl border border-white/40 bg-card/95 p-4 backdrop-blur-md">
              <div>
                <span className="block text-xs font-bold tracking-wider text-primary uppercase">
                  No prepayment needed
                </span>
                <span className="text-sm font-bold">Pay after you play</span>
              </div>
              <span aria-hidden className="size-2.5 rounded-full bg-brand-emerald" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
