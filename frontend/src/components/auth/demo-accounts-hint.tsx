import { FlaskConical } from "lucide-react";

import { usesMock } from "@/lib/api/config";

// Mirrors mocks/seed.ts DEMO_ACCOUNTS. Kept as literals so this component
// doesn't pull the mock backend into the page bundle.
const ACCOUNTS = [
  { role: "Admin", email: "admin@arenabook.pk", password: "Admin@123" },
  { role: "Player", email: "player@arenabook.pk", password: "Player@123" },
  { role: "Player 2", email: "player2@arenabook.pk", password: "Player@123" },
];

/** Mock mode only: the seeded demo accounts, shown under the sign-in form. */
export function DemoAccountsHint() {
  if (!usesMock("auth")) return null;
  return (
    <aside
      aria-label="Demo accounts"
      className="mt-6 rounded-xl border border-dashed bg-muted/60 px-4 py-3 text-xs text-muted-foreground"
    >
      <p className="mb-1.5 flex items-center gap-1.5 font-bold tracking-[0.08em] text-foreground uppercase">
        <FlaskConical className="size-3.5 text-primary" aria-hidden />
        Demo mode
      </p>
      <ul className="space-y-0.5">
        {ACCOUNTS.map((a) => (
          <li key={a.email}>
            <span className="font-semibold text-foreground">{a.role}:</span>{" "}
            <span className="font-mono">{a.email}</span> / <span className="font-mono">{a.password}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
