import React from "react";

const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-10 w-full border-t border-white/10 bg-gradient-to-b from-white/[0.03] to-transparent py-8 pb-24 md:pb-8">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent" />
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-xs tracking-wide text-white/45">
          © {year} SnapFlix. All rights reserved.
        </p>
        <p className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-white/60">
          <span>Designed and Developed with</span>
          <span className="text-red-500" aria-label="love">
            ♥
          </span>
          <span>by</span>
          <span className="rounded-md border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-white">
            FARHAN ANSARI
          </span>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
