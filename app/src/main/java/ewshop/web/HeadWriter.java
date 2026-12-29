package ewshop.web;

import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.web.util.HtmlUtils;

/** Writes the head that a request carries into the html file that is sent for it. */
public final class HeadWriter {
    /** What describes the page that the file is for. */
    private static final Pattern OLD_HEAD = Pattern.compile("""
            \\s*(?:<title>.*?</title>|<link rel="canonical"[^>]*>|<script type="application/ld\\+json">.*?</script>\
            |<meta (?:name|property)="(?:description|robots|(?:og|twitter):(?:title|description|url))"[^>]*>)""", Pattern.DOTALL);
    private static final String END_OF_HEAD = "</head>";

    private HeadWriter() {}

    public static String write(PageHead head, String html) {
        return OLD_HEAD.matcher(html).replaceAll("").replaceFirst(END_OF_HEAD, Matcher.quoteReplacement(tagsOf(head) + END_OF_HEAD));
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
