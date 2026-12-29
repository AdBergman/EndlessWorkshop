import { titled } from "./routeSeo";
import { SentHeadGoes } from "./PageSeo";

/**
 * For an address where nothing stands: no search should find it, and it stands for no other one. The server has sent the same head, with the
 * status 404: {@code PageHead.java}.
 *
 * @param thing what was asked for: "quest". Without it, any page
 */
export const NotHere = ({ thing }: { thing?: string }) => (
  <>
    <SentHeadGoes />
    <title>{titled(thing ? `No such ${thing}` : "Page not found")}</title>
    <meta name="robots" content="noindex" />
  </>
);
