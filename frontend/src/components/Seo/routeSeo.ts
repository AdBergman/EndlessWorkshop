export const SITE_NAME = "Endless Workshop";
export const SITE_URL = "https://endlessworkshop.dev";
export const DEFAULT_IMAGE_URL = `${SITE_URL}/logo512.png`;

/** What a page is called in a tab and in a search: what it is about first, the game last. The server has the same: Heading.java. */
export const titled = (words: string) => `${words} | Endless Legend 2`;

/** As much of a description as a search shows, cut at a word. The same as in Heading.java. */
export function cutForSearch(words: string, most = 155): string {
    if (words.length <= most) return words;
    const start = words.slice(0, most - 1);
    return `${start.slice(0, start.lastIndexOf(" ")).replace(/[\s,;:.]+$/, "")}…`;
}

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
        title: titled("Factions, how each one plays"),
        description:
            "Read how every Endless Legend 2 faction plays: what it starts with, what it cannot have, its traits, its powers and actions with prices, and its story.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Factions, how each one plays",
            description: "Endless Legend 2 factions with their traits, powers, prices and story.",
            url: `${SITE_URL}/factions`,
        },
    },
    tech: {
        path: "/tech",
        title: titled("Technologies, the tech tree by Era"),
        description:
            "Look up every Endless Legend 2 technology by Era, with what it opens, gives and costs. Plan your order of research with prices, and share it with a link.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Technologies, the tech tree by Era",
            description: "Endless Legend 2 technologies by Era, with what they open, give and cost, and plans for the order of research.",
            url: `${SITE_URL}/tech`,
        },
    },
    units: {
        path: "/units",
        title: titled("Units, stats and upgrades"),
        description:
            "Compare every Endless Legend 2 unit: Health, Damage, Range and Upkeep, what it costs, what it evolves from and into, its abilities, and how to get it.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Units, stats and upgrades",
            description: "Compare every Endless Legend 2 unit: Health, Damage, Range and Upkeep, what it costs, what it evolves from and into, its abilities, and how to get it.",
            url: `${SITE_URL}/units`,
        },
    },
    heroes: {
        path: "/heroes",
        title: titled("Heroes, skills and equipment"),
        description:
            "Compare every Endless Legend 2 hero by class, Council effect and traits, see how to get them, and read the skills of each class level by level.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Heroes, skills and equipment",
            description: "Endless Legend 2 heroes, their Council effects and their skills.",
            url: `${SITE_URL}/heroes`,
        },
    },
    cities: {
        path: "/cities",
        title: titled("Districts, improvements, resources"),
        description:
            "Look up every Endless Legend 2 District and city improvement: what it gives, what it costs, what its neighbours add, and what unlocks it.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Districts, improvements, resources",
            description: "Endless Legend 2 Districts and city improvements, with prices, effects and what unlocks them.",
            url: `${SITE_URL}/cities`,
        },
    },
    codex: {
        path: "/codex",
        title: titled("Codex, every word and effect explained"),
        description:
            "Look up every word, ability, status, trait and action of Endless Legend 2: what it does, who has it, and what brings it.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Codex, every word and effect explained",
            description: "Look up every word, ability, status, trait and action of Endless Legend 2: what it does, who has it, and what brings it.",
            url: `${SITE_URL}/codex`,
            about: "Endless Legend 2",
        },
    },
    quests: {
        path: "/quests",
        title: titled("Quests, all choices and rewards"),
        description:
            "Look up every Endless Legend 2 quest: what each answer asks for, what it gives and where it leads, and the whole story of each faction.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Quests, all choices and rewards",
            description: "Look up every Endless Legend 2 quest: what each answer asks for, what it gives and where it leads, and the whole story of each faction.",
            url: `${SITE_URL}/quests`,
            about: "Endless Legend 2 quests",
        },
    },
    summary: {
        path: "/summary",
        title: titled("Game report, your own match"),
        description:
            "Open the report of a finished Endless Legend 2 game: the scores, when each Era began, what every empire researched, and every City at the end.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Game report, your own match",
            description: "Shows the report of a finished Endless Legend 2 game: scores, Eras, technologies and Cities of every empire.",
            url: `${SITE_URL}/summary`,
        },
    },
    mods: {
        path: "/mods",
        title: titled("Mods, Essentials Pack and tools"),
        description:
            "Download the EL2 Essentials Pack and supporting Endless Legend 2 mods, with concise install guidance and release links.",
        indexable: true,
        jsonLd: {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Mods, Essentials Pack and tools",
            description: "Endless Legend 2 mod pack downloads, support tools, and installation guidance.",
            url: `${SITE_URL}/mods`,
            about: "Endless Legend 2 mods",
        },
    },
    info: {
        path: "/info",
        title: titled("About Endless Workshop"),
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

/** Lists that share the file of another page. The server writes these into it, so they are the same there: SitePages.java. */
export const viewSeo = {
    minorFactions: {
        path: "/factions?view=minor",
        title: titled("Minor factions and what they give"),
        description:
            "Every minor faction of Endless Legend 2: how it meets you, what it gives to the empire it joins, and what winning it over costs.",
    },
    treaties: {
        path: "/factions?view=treaties",
        title: titled("Treaties, what they cost and do"),
        description:
            "Every treaty and declaration of Endless Legend 2: what it does, what it costs to propose and to revoke, and when you can use it.",
    },
    customFaction: {
        path: "/factions?view=custom",
        title: titled("Custom faction, every trait and its points"),
        description:
            "Every trait for a custom faction in Endless Legend 2: what it does and costs, what it cannot go with, and what an affinity brings.",
    },
    events: {
        path: "/quests?view=events",
        title: titled("Events, every answer and reward"),
        description:
            "Every event of Endless Legend 2 by what lets it come, with all its answers and what each of them gives and takes.",
    },
    words: {
        path: "/codex?view=words",
        title: titled("Words of the game, what each means"),
        description:
            "Every word that Endless Legend 2 explains, from A to Z, with the first sentence of what the game says about it.",
    },
    effects: {
        path: "/codex?view=effects",
        title: titled("Abilities and statuses, what each does"),
        description:
            "Every ability and status of Endless Legend 2 with its icon: what it does, how long it stays, and who brings it.",
    },
    winning: {
        path: "/codex?view=winning",
        title: titled("Victory conditions, how to win"),
        description:
            "Every way to win a game of Endless Legend 2, the deeds, and what difficulty and game speed change.",
    },
};

export const PUBLIC_ROUTE_SEO = Object.values(publicRouteSeo);

export const INDEXABLE_PUBLIC_ROUTE_SEO = PUBLIC_ROUTE_SEO.filter((route) => route.indexable);
