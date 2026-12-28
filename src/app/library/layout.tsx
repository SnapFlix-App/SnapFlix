import type { Metadata } from "next";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "My Library",
  robots: NOINDEX_ROBOTS,
};

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
