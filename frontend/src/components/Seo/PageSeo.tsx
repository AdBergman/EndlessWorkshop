import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import {
    DEFAULT_IMAGE_URL,
    SITE_NAME,
    SITE_URL,
} from "@/components/Seo/routeSeo";
import { stringifyJsonLd } from "@/components/Seo/pageSeoJson";
import { useOpenedTitle } from "@/components/Seo/openedTitle";

type PageSeoProps = {
    title: string;
    description: string;
    path: string;
    imageUrl?: string;
    robots?: string;
    ogType?: string;
    children?: ReactNode;
    /** False: the text that the server has sent stays until {@link PageIsThere} stands on the page, which still waits for its answer. */
    isThere?: boolean;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

/** What the server has sent in the head. Search engines read it before any script runs. After that the page writes its own, and only one may stay. */
const sent = document.head.querySelectorAll(
    'title, meta:is([name="description"], [name="robots"], [name^="twitter:"], [property^="og:"]), link[rel="canonical"], script[type="application/ld+json"]'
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

export default function PageSeo({
    title,
    description,
    path,
    imageUrl = DEFAULT_IMAGE_URL,
    robots = "index, follow",
    ogType = "website",
    children,
    isThere = true,
    jsonLd,
}: PageSeoProps) {
    const canonicalUrl = buildCanonicalUrl(path);
    const jsonLdNodes = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
    const opened = useOpenedTitle();

    return (
        <>
            <SentHeadGoes />
            {isThere && <PageIsThere />}
            <Helmet prioritizeSeoTags>
                <title>{opened ?? title}</title>
                <meta name="description" content={description} />
                <meta name="robots" content={robots} />

                <link rel="canonical" href={canonicalUrl} />

                <meta property="og:site_name" content={SITE_NAME} />
                <meta property="og:type" content={ogType} />
                <meta property="og:title" content={title} />
                <meta property="og:description" content={description} />
                <meta property="og:url" content={canonicalUrl} />
                <meta property="og:image" content={imageUrl} />

                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={title} />
                <meta name="twitter:description" content={description} />
                <meta name="twitter:image" content={imageUrl} />

                <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
                <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
                <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
                <link rel="shortcut icon" href="/favicon.ico" />
                <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
                <link rel="manifest" href="/manifest.json" />

                {jsonLdNodes.map((node, index) => (
                    <script key={`${canonicalUrl}-jsonld-${index}`} type="application/ld+json">
                        {stringifyJsonLd(node)}
                    </script>
                ))}

                {children}
            </Helmet>
        </>
    );
}
