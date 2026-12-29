import { useEffect, useLayoutEffect } from "react";
import { SITE_URL } from "@/components/Seo/routeSeo";
import { stringifyJsonLd } from "@/components/Seo/pageSeoJson";
import { useOpenedTitle } from "@/components/Seo/openedTitle";

type PageSeoProps = {
    title: string;
    description: string;
    path: string;
    robots?: string;
    /** False: the text that the server has sent stays until {@link PageIsThere} stands on the page, which still waits for its answer. */
    isThere?: boolean;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

/**
 * What the server has sent in the head about this page. Search engines read it before any script runs. After that the page writes its own,
 * and only one may stay. What is the same on every page, such as the name of the site, its picture and the icons, stays as it was sent.
 */
const sent = document.head.querySelectorAll(
    'title, link[rel="canonical"], script[type="application/ld+json"], meta:is([name="description"], [name="robots"]), ' +
        'meta:is([property="og:title"], [property="og:description"], [property="og:url"], [name="twitter:title"], [name="twitter:description"])'
);

/** The text that the server has sent beside the place of the page. It goes when the page has as much to say itself. */
export function PageIsThere() {
    // Before the page is painted, or both would be seen.
    useLayoutEffect(() => document.getElementById("sent")?.remove(), []);
    return null;
}

/** The head that the server has sent goes when the page writes its own. */
export function SentHeadGoes() {
    useEffect(() => sent.forEach((tag) => tag.remove()), []);
    return null;
}

function buildCanonicalUrl(path: string): string {
    if (!path || path === "/") {
        return SITE_URL;
    }

    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** React itself puts a title, a meta and a link into the head, and takes them away with the page. */
export default function PageSeo({ title, description, path, robots = "index, follow", isThere = true, jsonLd = [] }: PageSeoProps) {
    const canonicalUrl = buildCanonicalUrl(path);
    const opened = useOpenedTitle();

    return (
        <>
            <SentHeadGoes />
            {isThere && <PageIsThere />}
            <title>{opened ?? title}</title>
            <meta name="description" content={description} />
            <meta name="robots" content={robots} />
            <link rel="canonical" href={canonicalUrl} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={canonicalUrl} />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            {[jsonLd].flat().map((node, index) => (
                <script key={index} type="application/ld+json">
                    {stringifyJsonLd(node)}
                </script>
            ))}
        </>
    );
}
