import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PageSeo from "./PageSeo";
import { TabTitle } from "./TabTitle";

function renderPageSeo() {
    return render(
        <PageSeo
            title="EL2 Tech Tree Planner | Endless Workshop"
            description="Explore the Endless Legend 2 technology tree, view unlocks, and plan research paths."
            path="/tech"
            jsonLd={[
                {
                    "@context": "https://schema.org",
                    "@type": "WebPage",
                    name: "EL2 Tech Tree Planner",
                },
                {
                    "@context": "https://schema.org",
                    "@type": "BreadcrumbList",
                    itemListElement: [],
                },
            ]}
        />
    );
}

afterEach(() => {
    cleanup();
    document.head.innerHTML = "";
});

describe("PageSeo", () => {
    it("writes core metadata into the document head", () => {
        renderPageSeo();

        expect(document.title).toBe("EL2 Tech Tree Planner | Endless Workshop");
        expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
            "content",
            "Explore the Endless Legend 2 technology tree, view unlocks, and plan research paths."
        );
        expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
        expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
            "href",
            "https://endlessworkshop.dev/tech"
        );
        expect(document.head.querySelector('meta[property="og:title"]')).toHaveAttribute(
            "content",
            "EL2 Tech Tree Planner | Endless Workshop"
        );
        expect(document.head.querySelector('meta[property="og:description"]')).toHaveAttribute(
            "content",
            "Explore the Endless Legend 2 technology tree, view unlocks, and plan research paths."
        );
        expect(document.head.querySelector('meta[property="og:url"]')).toHaveAttribute(
            "content",
            "https://endlessworkshop.dev/tech"
        );
        expect(document.head.querySelector('meta[name="twitter:title"]')).toHaveAttribute(
            "content",
            "EL2 Tech Tree Planner | Endless Workshop"
        );
    });

    it("supports one or more JSON-LD payloads", async () => {
        renderPageSeo();

        await waitFor(() => {
            expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(2);
        });

        const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));

        expect(scripts).toHaveLength(2);
        expect(JSON.parse(scripts[0].textContent ?? "{}")).toMatchObject({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "EL2 Tech Tree Planner",
        });
        expect(JSON.parse(scripts[1].textContent ?? "{}")).toMatchObject({
            "@type": "BreadcrumbList",
        });
    });

    it("escapes JSON-LD script text without changing parsed data", async () => {
        render(
            <PageSeo
                title="Unsafe Test"
                description="Escaping test"
                path="/tech"
                jsonLd={{
                    "@context": "https://schema.org",
                    "@type": "WebPage",
                    name: "</script><script>alert(1)</script>",
                }}
            />
        );

        await waitFor(() => {
            expect(document.querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
        });

        const scriptText = document.querySelector('script[type="application/ld+json"]')?.textContent ?? "";
        expect(scriptText).not.toContain("</script>");
        expect(scriptText).toContain("\\u003c/script>");
        expect(JSON.parse(scriptText)).toMatchObject({
            name: "</script><script>alert(1)</script>",
        });
    });

    it("takes the place of what the server has sent, so that a page has one title and one address, also after going to another page", async () => {
        document.head.innerHTML =
            '<link rel="icon" href="/favicon.svg"><meta property="og:image" content="logo.png"><title>Sent</title>' +
            '<meta name="description" content="Sent"><link rel="canonical" href="https://example.org/sent">' +
            '<meta property="og:title" content="Sent"><script type="application/ld+json">{}</script>';
        vi.resetModules();
        const { default: LaterPageSeo } = await import("./PageSeo");
        const inHead = () => ({
            title: [...document.querySelectorAll("title")].map((tag) => tag.textContent),
            address: [...document.querySelectorAll('link[rel="canonical"]')].map((tag) => tag.getAttribute("href")),
            words: [...document.querySelectorAll('meta[name="description"], meta[property="og:title"]')].map((tag) => tag.getAttribute("content")),
        });
        const { rerender } = render(<LaterPageSeo key="own" title="Own" description="About it" path="/own" />);
        expect(inHead()).toEqual({ title: ["Own"], address: ["https://endlessworkshop.dev/own"], words: ["About it", "Own"] });
        expect(document.querySelector('script[type="application/ld+json"]')).toBeNull();

        rerender(<LaterPageSeo key="next" title="Next" description="About that" path="/next" />);
        expect(inHead()).toEqual({ title: ["Next"], address: ["https://endlessworkshop.dev/next"], words: ["About that", "Next"] });
        // What is the same on every page is not written a second time.
        expect(document.querySelectorAll('link[rel="icon"], meta[property="og:image"]')).toHaveLength(2);
    });

    it("takes away the text that the server has sent only when the page has as much to say", () => {
        document.body.insertAdjacentHTML("beforeend", '<div id="sent"><h1>Reed Folk</h1></div>');
        const page = (isThere: boolean) => <PageSeo title="Own" description="Own" path="/own" isThere={isThere} />;
        const { rerender } = render(page(false));
        expect(document.getElementById("sent")).toHaveTextContent("Reed Folk");
        rerender(page(true));
        expect(document.getElementById("sent")).toBeNull();
    });

    it("has the title of what is open in a table, and its own again when that is closed", () => {
        const page = (open?: string) => (
            <>
                <PageSeo title="Units" description="Own" path="/units" />
                {open && <TabTitle title={open} />}
            </>
        );
        const { rerender } = render(page());
        expect(document.title).toBe("Units");
        rerender(page("Heron"));
        expect([...document.querySelectorAll("title")].map((tag) => tag.textContent)).toEqual(["Heron"]);
        expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute("href", "https://endlessworkshop.dev/units");
        rerender(page("Moss"));
        expect(document.title).toBe("Moss");
        rerender(page());
        expect(document.title).toBe("Units");
    });
});
