import { Logo } from "@/components/ui";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-cream bg-mehndi">
      <div className="container-lux relative flex min-h-[75vh] items-center justify-center py-16">
        <div className="card w-full max-w-md p-8 sm:p-10">
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo size={96} />
            <h1 className="mt-2 text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-charcoal-400">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
