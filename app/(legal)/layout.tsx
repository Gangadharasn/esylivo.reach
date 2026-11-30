import Link from "next/link";

import { Logo } from "@/components/logo";

// Plain, readable layout for the Privacy Policy and Terms (public, no login).
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="flex gap-4 text-sm font-medium text-slate-600">
            <Link href="/privacy" className="hover:text-slate-900">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-slate-900">
              Terms
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <article className="space-y-4 text-[15px] leading-7 text-slate-700 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:text-slate-900 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc [&_a]:font-medium [&_a]:text-brand-600 [&_a]:underline [&_strong]:text-slate-900">
          {children}
        </article>
      </main>
      <footer className="border-t border-slate-100 py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} Esylivo · <a href="mailto:esylivo@gmail.com">esylivo@gmail.com</a>
      </footer>
    </div>
  );
}
