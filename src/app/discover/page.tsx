import { Metadata, NextPage } from "next/types";
import dynamic from "next/dynamic";
import { Suspense } from "react";
import Footer from "@/components/ui/layout/Footer";
import PopcornTvLoader from "@/components/ui/other/PopcornTvLoader";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";

const DiscoverListGroup = dynamic(() => import("@/components/sections/Discover/ListGroup"));

export const metadata: Metadata = {
  title: "New & Popular Movies & TV Shows",
  description: `Discover trending, popular, top-rated, and upcoming movies and TV shows filtered by genre, year, and rating on ${SITE_NAME}.`,
  alternates: {
    canonical: absoluteUrl("/discover"),
  },
  openGraph: {
    title: `New & Popular Movies & TV Shows | ${SITE_NAME}`,
    description: `Browse trending, popular, and top-rated movies and TV shows on ${SITE_NAME}.`,
    url: absoluteUrl("/discover"),
  },
};

const DiscoverPage: NextPage = () => {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <PopcornTvLoader size="lg" label="Loading new & popular" />
        </div>
      }
    >
      <div className="flex flex-col">
        <h1 className="sr-only">New &amp; Popular Movies &amp; TV Shows</h1>
        <DiscoverListGroup />
        <Footer />
      </div>
    </Suspense>
  );
};

export default DiscoverPage;
