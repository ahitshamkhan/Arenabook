import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-6 py-16 sm:py-24">
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl md:text-6xl">
          ArenaBook
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
          Book indoor cricket, football, table tennis and badminton courts in
          Islamabad.
        </p>
        <Button size="lg" className="mt-8 h-11 px-6 text-base">
          Find a court
        </Button>
      </section>
    </main>
  );
}
