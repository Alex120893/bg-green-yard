import "server-only";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { readConfiguration } from "./configuration";
import { seoSchema } from "./management-model";
export async function applyPageSeo(base: Metadata): Promise<Metadata> {
  const path = (await headers()).get("x-cms-path");
  if (!path) return base;
  const config = seoSchema.safeParse(await readConfiguration("seo"));
  const page = config.success
    ? config.data.pages.find((p) => p.path === path)
    : null;
  if (!page) return base;
  return {
    ...base,
    ...(page.title ? { title: page.title } : {}),
    ...(page.description ? { description: page.description } : {}),
    openGraph: {
      ...base.openGraph,
      ...(page.ogTitle || page.title
        ? { title: page.ogTitle || page.title }
        : {}),
      ...(page.ogDescription || page.description
        ? { description: page.ogDescription || page.description }
        : {}),
      ...(page.image ? { images: [page.image] } : {}),
    },
    twitter: {
      ...base.twitter,
      ...(page.ogTitle || page.title
        ? { title: page.ogTitle || page.title }
        : {}),
      ...(page.ogDescription || page.description
        ? { description: page.ogDescription || page.description }
        : {}),
      ...(page.image ? { images: [page.image] } : {}),
    },
  };
}
