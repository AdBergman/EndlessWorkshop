import { useEffect } from "react";
import { SITE_URL } from "@/components/Seo/routeSeo";
import { stringifyJsonLd } from "@/components/Seo/pageSeoJson";
import { useOpenedTitle } from "@/components/Seo/openedTitle";

type PageSeoProps = {
    title: string;
    description: string;
    path: string;
    robots?: string;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
};

/**
 * What the server has sent in the head about this page. Whoever gets a link to it sees this, and a search does. After that the page writes its own,
 * and only one may stay. What is the same on every page, such as the name of the site, its picture and the icons, stays as it was sent.
 */
const sent = document.head.querySelectorAll(
    'title, link[rel="canonical"], script[type="application/ld+json"], meta:is([name="description"], [name="robots"]), ' +
        'meta:is([property="og:title"], [property="og:description"], [property="og:url"], [name="twitter:title"], [name="twitter:description"])'
);

/** What it says about the row of the address. A row itself does not have all of these words. */
const sentTitle = document.title;
const sentDescription = document.head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content;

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
export default function PageSeo({ title, description, path, robots = "index, follow", jsonLd = [] }: PageSeoProps) {
    const canonicalUrl = buildCanonicalUrl(path);
    const shown = useOpenedTitle() ?? title;
    const about = (shown !== title && shown === sentTitle && sentDescription) || description;

    return (
        <>
            <SentHeadGoes />
            <title>{shown}</title>
            <meta name="description" content={about} />
            <meta name="robots" content={robots} />
            <link rel="canonical" href={canonicalUrl} />
            <meta property="og:title" content={shown} />
            <meta property="og:description" content={about} />
            <meta property="og:url" content={canonicalUrl} />
            <meta name="twitter:title" content={shown} />
            <meta name="twitter:description" content={about} />
            {[jsonLd].flat().map((node, index) => (
                <script key={index} type="application/ld+json">
                    {stringifyJsonLd(node)}
                </script>
            ))}
        </>
    );
}
