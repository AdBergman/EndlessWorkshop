export const SITE_NAME = "Endless Workshop";
export const SITE_URL = "https://endlessworkshop.dev";
export const DEFAULT_IMAGE_URL = `${SITE_URL}/logo512.png`;

type JsonLdNode = Record<string, unknown>;

export type PublicRouteSeoKey =
    | "home"
    | "factions"
    | "tech"
    | "units"
    | "heroes"
    | "cities"
    | "codex"
    | "quests"
    | "summary"
    | "mods"
    | "info";

export type AppRouteSeoKey = Exclude<PublicRouteSeoKey, "home">;

export type PublicRouteSeoConfig = {
    path: string;
    title: string;
    description: string;
    robots?: string;
    imageUrl?: string;
    ogType?: string;
    indexable: boolean;
    jsonLd?: JsonLdNode | JsonLdNode[];
};

// SPA shell metadata only. Generated/legacy SEO routes such as
// /encyclopedia/units/:slug and /units/:slug are backend-owned and intentionally
// kept alive for search engines.
export const publicRouteSeo: Record<PublicRouteSeoKey, PublicRouteSeoConfig> = {
    home: {
        path: "/",
        title: "Endless Workshop | Endless Legend 2 Tools and References",
        description:
            "Interactive Endless Legend 2 tools and references for tech planning, unit evolution, codex browsing, mods, and end-game report analysis.",
        robots: "noindex, follow",
        indexable: false,
    },
    factions: {
        path: "/factions",
        title: "EL2 Factions | Endless Workshop",
        description:
            "Read how every Endless Legend 2 faction plays: what it starts with, what it cannot have, its traits, its powers and actions with their prices, and its story.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Factions",
            description: "Endless Legend 2 factions with their traits, powers, prices and story.",
            url: `${SITE_URL}/factions`,
        },
    },
    tech: {
        path: "/tech",
        title: "EL2 Technologies | Endless Workshop",
        description:
            "Look up every Endless Legend 2 technology by Era, with what it opens, gives and costs. Plan your order of research with prices, and share it with a link.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Technologies",
            description: "Endless Legend 2 technologies by Era, with what they open, give and cost, and plans for the order of research.",
            url: `${SITE_URL}/tech`,
        },
    },
    units: {
        path: "/units",
        title: "EL2 Unit Evolution Explorer | Endless Workshop",
        description:
            "Explore Endless Legend 2 unit evolution, stats, and progression with the EWShop interactive unit explorer.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Unit Evolution Explorer",
            description: "Interactive Endless Legend 2 unit evolution explorer and reference.",
            url: `${SITE_URL}/units`,
        },
    },
    heroes: {
        path: "/heroes",
        title: "EL2 Heroes and Skills | Endless Workshop",
        description:
            "Compare every Endless Legend 2 hero by class, Council effect and traits, see how to get them, and read the skills of each class level by level.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Heroes and Skills",
            description: "Endless Legend 2 heroes, their Council effects and their skills.",
            url: `${SITE_URL}/heroes`,
        },
    },
    cities: {
        path: "/cities",
        title: "EL2 Districts and Improvements | Endless Workshop",
        description:
            "Look up every Endless Legend 2 District and city improvement: what it gives, what it costs, what its neighbours add, and what unlocks it.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Districts and Improvements",
            description: "Endless Legend 2 Districts and city improvements, with prices, effects and what unlocks them.",
            url: `${SITE_URL}/cities`,
        },
    },
    codex: {
        path: "/codex",
        title: "EL2 Codex Encyclopedia | Endless Workshop",
        description:
            "Browse the Endless Legend 2 codex, encyclopedia entries, and cross-linked workshop reference data in Endless Workshop.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "EL2 Codex Encyclopedia",
            description: "Searchable Endless Legend 2 codex and encyclopedia reference.",
            url: `${SITE_URL}/codex`,
            about: "Endless Legend 2",
        },
    },
    quests: {
        path: "/quests",
        title: "EL2 Quest Explorer | Endless Workshop",
        description:
            "Browse Endless Legend 2 quests, objectives, requirements, rewards, branches, and archive transcripts in Endless Workshop.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "EL2 Quest Explorer",
            description: "Endless Legend 2 quest archive, objectives, and transcript explorer.",
            url: `${SITE_URL}/quests`,
            about: "Endless Legend 2 quests",
        },
    },
    summary: {
        path: "/summary",
        title: "Game report, your own match | Endless Legend 2",
        description:
            "Open the report of a finished Endless Legend 2 game in your browser: the scores, when each Era began, what every empire researched, and every City at the end.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Endless Legend 2 Game report",
            description: "Shows the report of a finished Endless Legend 2 game: scores, Eras, technologies and Cities of every empire.",
            url: `${SITE_URL}/summary`,
        },
    },
    mods: {
        path: "/mods",
        title: "EL2 Mods | Essentials Pack & Tools | Endless Workshop",
        description:
            "Download the EL2 Essentials Pack and supporting Endless Legend 2 mods, with concise install guidance and release links.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "EL2 Mods",
            description: "Endless Legend 2 mod pack downloads, support tools, and installation guidance.",
            url: `${SITE_URL}/mods`,
            about: "Endless Legend 2 mods",
        },
    },
    info: {
        path: "/info",
        title: "About Endless Workshop | Endless Legend 2 Tools",
        description:
            "Learn about Endless Workshop, an interactive Endless Legend 2 reference and planning tool for tech trees, units, saves, codex data, and mods.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: "About Endless Workshop",
            description: "About Endless Workshop and its Endless Legend 2 reference tools.",
            url: `${SITE_URL}/info`,
        },
    },
};

export const PUBLIC_ROUTE_SEO = Object.values(publicRouteSeo);

export const INDEXABLE_PUBLIC_ROUTE_SEO = PUBLIC_ROUTE_SEO.filter((route) => route.indexable);
