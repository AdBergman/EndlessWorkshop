package ewshop.core;

import java.util.Optional;

/**
 * What a search engine reads of a page before any script runs. A request that carries one gets it written into the html file that is sent.
 *
 * @param title       of the tab and in the results of a search
 * @param description empty for a page that nobody should find
 * @param address     the one that a search engine should know the page by, without the name of the site. Empty for a page that nobody should find
 * @param listed      a search engine may show it
 * @param content     html for the middle of the page
 */
public record PageHead(String title, Optional<String> description, Optional<String> address, boolean listed, String content) {
    public static final String SITE = "https://endlessworkshop.dev";

    /** The name of the request attribute. */
    public static final String IN_REQUEST = PageHead.class.getName();
}
