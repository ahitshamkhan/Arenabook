import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";
import { Logo } from "@/components/layout/logo";

// Split card from design/login: dark brand panel (lg+) beside the form.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="grid w-full max-w-[1240px] grid-cols-1 overflow-hidden rounded-2xl bg-card shadow-2xl lg:min-h-[720px] lg:grid-cols-12">
        <AuthBrandPanel />
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-7 lg:px-16 lg:py-16">
          <div className="mx-auto w-full max-w-md">
            {/* The brand panel is hidden below lg; keep a way home. */}
            <Logo className="mb-8 lg:hidden" />
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
