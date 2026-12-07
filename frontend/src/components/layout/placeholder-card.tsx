import type { LucideIcon } from "lucide-react";

type PlaceholderCardProps = {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
};

/** Empty-state card for routes whose real screen arrives in a later feature. */
export function PlaceholderCard({
  icon: Icon,
  title,
  children,
}: PlaceholderCardProps) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
