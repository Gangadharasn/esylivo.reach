import Link from "next/link";

import { GrainPanel } from "@/components/auth/grain-panel";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <section className="min-h-[100dvh] bg-white p-3 text-black antialiased">
      <div className="grid min-h-[calc(100dvh-1.5rem)] gap-3 lg:grid-cols-[0.94fr_1.06fr] lg:gap-6">
        {/* Left: the form */}
        <div className="flex flex-col rounded-md border border-black/15 bg-white px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
          <Link href="/" className="animate-element w-fit">
            <Logo />
          </Link>
          <div className="flex flex-1 items-center py-10 lg:py-16">
            <div className="mx-auto w-full max-w-[520px]">{children}</div>
          </div>
          <p className="text-center text-xs text-black/35">© {new Date().getFullYear()} Esylivo. Your data stays private to your account.</p>
        </div>

        {/* Right: orange grain hero */}
        <div className="relative hidden overflow-hidden rounded-md bg-black p-8 text-white sm:p-12 lg:flex">
          <GrainPanel />
          <div className="relative z-10 w-full">
            <h2 className="animate-element animate-delay-300 max-w-[620px] text-5xl font-medium tracking-[-0.05em] sm:text-6xl lg:pt-16 lg:text-[64px] lg:leading-[0.98] xl:text-[70px]">
              Search less,
              <br />
              Get hired faster
            </h2>
            <p className="animate-element animate-delay-500 mt-6 max-w-sm text-base text-white/70 xl:text-lg">
              Jobs from LinkedIn, Naukri, Indeed and Foundit, with a resume tailored to each one and the recruiter&apos;s contact ready.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
