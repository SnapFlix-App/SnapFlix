"use client";

import { cn } from "@/utils/helpers";
import React from "react";
import { IoHeart } from "react-icons/io5";

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className }) => {
  const year = new Date().getFullYear();

  return (
    <footer
      className={cn(
        "sf-glass relative mt-8 w-full rounded-none border-x-0 border-b-0 text-zinc-300 select-none px-5 py-6 pb-[max(6.5rem,calc(env(safe-area-inset-bottom)+5.5rem))] sm:px-10 md:px-16 md:py-6",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-[#E50914]/70 to-transparent" />
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <p className="text-zinc-500 text-center sm:text-left">
          © {year} SnapFlix. All rights reserved.
        </p>

        <div className="flex items-center gap-1.5 text-zinc-400 text-center sm:text-right flex-wrap justify-center">
          <span>Designed and Developed with</span>
          <IoHeart className="text-[#E50914] fill-[#E50914] shrink-0 inline-block" size={13} />
          <span>by</span>
          <a
            href="https://ansarixfarhan.cloud"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-bold tracking-wider text-xs transition-all duration-200 hover:scale-105"
          >
            FARHAN ANSARI
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
