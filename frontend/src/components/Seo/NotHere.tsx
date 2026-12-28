import { Helmet } from "react-helmet-async";
import { titled } from "./routeSeo";
import { PageIsThere, SentHeadGoes } from "./PageSeo";

/**
 * For an address where nothing stands: no search should find it, and it stands for no other one. The server has sent the same head, with the
 * status 404: {@code SitePages.java}.
 *
 * @param thing what was asked for: "quest"
 */
export const NotHere = ({ thing }: { thing: string }) => (
  <>
    <PageIsThere />
    <SentHeadGoes />
    <Helmet>
      <title>{titled(`No such ${thing}`)}</title>
      <meta name="robots" content="noindex" />
    </Helmet>
  </>
);
