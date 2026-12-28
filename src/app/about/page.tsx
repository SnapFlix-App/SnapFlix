import FAQ from "@/components/sections/About/FAQ";
import { FAQS } from "@/components/sections/About/faqs";
import JsonLd from "@/components/seo/JsonLd";
import Footer from "@/components/ui/layout/Footer";
import { SITE_NAME, absoluteUrl, buildBreadcrumbJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { NextPage } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Help Center & FAQ",
  description: `Learn how ${SITE_NAME} works, browse frequently asked questions about our movie and TV show catalog, playback, and watchlist features.`,
  alternates: {
    canonical: absoluteUrl("/about"),
  },
  openGraph: {
    title: `Help Center & FAQ | ${SITE_NAME}`,
    description: `Answers to common questions about ${SITE_NAME}.`,
    url: absoluteUrl("/about"),
  },
};

const highlights = [
  { label: "Catalog", value: "Movies & series" },
  { label: "Playback", value: "Adaptive streams" },
  { label: "Library", value: "Saved on your account" },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.description,
    },
  })),
};

const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "Home", url: "/" },
  { name: "Help Center & FAQ", url: "/about" },
]);

const AboutPage: NextPage = () => {
  return (
    <div className="flex min-h-screen flex-col justify-between pt-16">
      <JsonLd data={[faqJsonLd, breadcrumbJsonLd]} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-8 md:px-8">
        <header className="cinema-panel relative overflow-hidden rounded-3xl px-6 py-8 md:px-8">
          <div className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-[#E50914]/25 blur-3xl" />
          <h1 className="text-3xl font-semibold tracking-tight text-balance text-white md:text-5xl">
            How SnapFlix works
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 md:text-base">
            A cinema catalog for discovering movies and series, picking up where you left off, and
            keeping a watchlist of your own.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {highlights.map((item) => (
              <div key={item.label} className="sf-chip rounded-2xl px-4 py-3">
                <p className="text-xs font-medium text-zinc-500">{item.label}</p>
                <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </header>

        <Suspense>
          <FAQ />
        </Suspense>

        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#161618] px-6 py-5 text-center md:flex-row md:text-left">
          <div>
            <h3 className="text-base font-bold text-white md:text-lg">Still stuck?</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Reach out at{" "}
              <a
                href="mailto:snapflix@ansarixfarhan.cloud"
                className="font-medium text-white underline decoration-white/30 underline-offset-2 hover:decoration-white"
              >
                snapflix@ansarixfarhan.cloud
              </a>{" "}
              for playback, account, or feedback help.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2.5 sm:flex-nowrap">
            <a
              href="https://t.me/snapflixofficial"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap rounded-md border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/[0.12] md:text-sm"
            >
              Join Telegram
            </a>
            <a
              href="mailto:snapflix@ansarixfarhan.cloud"
              className="whitespace-nowrap rounded-md bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(229,9,20,0.35)] transition hover:bg-[#B81D24] md:text-sm"
            >
              Contact support
            </a>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AboutPage;
