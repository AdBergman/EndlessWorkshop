package ewshop.platform;

import ewshop.core.PageHead;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.web.util.HtmlUtils;

/** Writes the head and the content that a request carries into the html file that is sent for it. */
final class HeadWriter {
    /** What describes the page that the file is for. */
    private static final Pattern OLD_HEAD = Pattern.compile("""
            \\s*(?:<title>.*?</title>|<link rel="canonical"[^>]*>|<script type="application/ld\\+json">.*?</script>\
            |<meta (?:name|property)="(?:description|robots|(?:og|twitter):(?:title|description|url))"[^>]*>)""", Pattern.DOTALL);
    private static final String END_OF_HEAD = "</head>";
    /** The page of the encyclopedia is the file itself. */
    private static final String END_OF_CONTENT = "</main>";
    /** In the files of the site a script draws the page. What is sent stands beside its place: the page takes it away when it stands itself. */
    private static final String DRAWN = "<div id=\"root\"></div>";

    private HeadWriter() {}

    static String write(PageHead head, String html) {
        String without = OLD_HEAD.matcher(html).replaceAll("");
        return without.replaceFirst(END_OF_HEAD, Matcher.quoteReplacement(tagsOf(head) + END_OF_HEAD))
                .replaceFirst(END_OF_CONTENT, Matcher.quoteReplacement(head.content() + END_OF_CONTENT))
                .replaceFirst(DRAWN, Matcher.quoteReplacement(DRAWN + "\n<div id=\"sent\" class=\"page written\">" + head.content() + "</div>"));
    }

    private static String tagsOf(PageHead head) {
        var tags = new StringBuilder("<title>" + escaped(head.title()) + "</title>\n");
        tags.append(meta("name", "robots", head.listed() ? "index, follow" : "noindex"));
        tags.append(meta("property", "og:title", head.title())).append(meta("name", "twitter:title", head.title()));
        head.description().ifPresent(words -> tags.append(meta("name", "description", words)).append(meta("property", "og:description", words))
                .append(meta("name", "twitter:description", words)));
        head.address().map(PageHead.SITE::concat).ifPresent(address -> tags.append("<link rel=\"canonical\" href=\"" + escaped(address) + "\" />\n")
                .append(meta("property", "og:url", address)));
        return tags.toString();
    }

    private static String meta(String attribute, String name, String content) {
        return "<meta " + attribute + "=\"" + name + "\" content=\"" + escaped(content) + "\" />\n";
    }

    private static String escaped(String words) {
        return HtmlUtils.htmlEscape(words, "UTF-8");
    }
}
