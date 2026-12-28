import { siteConfig } from "@/config/site";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: `Welcome Back to ${siteConfig.name}`,
  robots: NOINDEX_ROBOTS,
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}

