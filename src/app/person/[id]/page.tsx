import type { Metadata } from "next";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { getPersonDetails } from "@/actions/catalog";
import JsonLd from "@/components/seo/JsonLd";
import {
  DEFAULT_OG_IMAGE,
  SITE_NAME,
  absoluteUrl,
  buildBreadcrumbJsonLd,
  parseIdFromSlug,
  personPath,
  tmdbImageUrl,
  truncateDescription,
} from "@/lib/seo";
import PersonDetailClient from "./PersonDetailClient";

const loadPerson = cache(async (id: number) => getPersonDetails(id));

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) return { title: "Person Not Found" };

  const result = await loadPerson(id);
  if (!("data" in result) || !result.data) {
    return {
      title: `Person #${id}`,
      alternates: { canonical: absoluteUrl(`/person/${id}`) },
    };
  }

  const person = result.data;
  const name = person.name || `Person #${id}`;
  const metaTitle = `${name} — Movies, TV Shows & Biography`;
  const description = truncateDescription(
    person.biography ||
      `Explore ${name}'s biography, filmography, known-for movies, and TV shows on ${SITE_NAME}.`,
    155,
  );
  const canonical = absoluteUrl(personPath(id, name));
  const ogImage = tmdbImageUrl(person.profile_path, "w500") || DEFAULT_OG_IMAGE;

  return {
    title: metaTitle,
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "profile",
      url: canonical,
      siteName: SITE_NAME,
      title: `${metaTitle} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: ogImage,
          alt: name,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${metaTitle} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function PersonDetailPage({ params }: PageProps) {
  const { id: rawId } = await params;
  const id = parseIdFromSlug(rawId);
  if (!id) notFound();

  const result = await loadPerson(id);
  if ("error" in result && result.error === "not-found") notFound();

  const person = "data" in result ? result.data : undefined;
  const canonicalPath = person ? personPath(id, person.name) : null;
  if (canonicalPath && rawId !== canonicalPath.replace(/^\/person\//, "")) {
    permanentRedirect(canonicalPath);
  }

  const structuredData = person ? buildPersonJsonLd(id, person) : null;

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <PersonDetailClient id={id} initialData={person} />
    </>
  );
}

function buildPersonJsonLd(id: number, person: any) {
  const name = person.name || `Person #${id}`;
  const url = absoluteUrl(personPath(id, name));
  const image = tmdbImageUrl(person.profile_path, "w500") || DEFAULT_OG_IMAGE;

  const sameAs: string[] = [];
  if (person.external_ids?.imdb_id) {
    sameAs.push(`https://www.imdb.com/name/${person.external_ids.imdb_id}`);
  }
  if (person.external_ids?.instagram_id) {
    sameAs.push(`https://www.instagram.com/${person.external_ids.instagram_id}`);
  }
  if (person.external_ids?.twitter_id) {
    sameAs.push(`https://x.com/${person.external_ids.twitter_id}`);
  }

  const personSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    url,
    image,
    ...(person.biography ? { description: truncateDescription(person.biography, 300) } : {}),
    ...(person.birthday ? { birthDate: person.birthday } : {}),
    ...(person.deathday ? { deathDate: person.deathday } : {}),
    ...(person.known_for_department ? { jobTitle: person.known_for_department } : {}),
    ...(person.place_of_birth ? { birthPlace: person.place_of_birth } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "People", url: "/discover" },
    { name, url: personPath(id, name) },
  ]);

  return [personSchema, breadcrumbs];
}
