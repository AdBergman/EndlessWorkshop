package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import java.util.Collection;
import java.util.List;
import org.springframework.web.util.HtmlUtils;

/** A piece of a page. A text becomes one only here, where its signs are escaped, so nothing that the game says can be a tag. */
record Html(String code) {
    static final Html NOTHING = new Html("");

    static Html text(String words) {
        return new Html(escaped(words));
    }

    static Html all(Html... parts) {
        return all(List.of(parts));
    }

    static Html all(Collection<Html> parts) {
        return new Html(parts.stream().map(Html::code).collect(joining()));
    }

    static Html tag(String name, Html... inside) {
        return new Html("<" + name + ">" + all(inside).code + "</" + name + ">");
    }

    static Html tag(String name, Collection<Html> inside) {
        return tag(name, all(inside));
    }

    /** @param style the class that the style sheet knows it by */
    static Html styled(String name, String style, Html... inside) {
        return new Html("<" + name + " class=\"" + escaped(style) + "\">" + all(inside).code + "</" + name + ">");
    }

    /** @param label what a screen reader calls these links */
    static Html navigation(String style, String label, Html... inside) {
        return new Html("<nav class=\"" + escaped(style) + "\" aria-label=\"" + escaped(label) + "\">" + all(inside).code + "</nav>");
    }

    static Html link(String address, String words) {
        return new Html("<a href=\"" + escaped(address) + "\">" + escaped(words) + "</a>");
    }

    static Html button(String address, String words) {
        return new Html("<a class=\"button\" href=\"" + escaped(address) + "\">" + escaped(words) + "</a>");
    }

    /** Works without a script: it leads to the search of the Codex. */
    static Html search(String words) {
        return new Html("<form action=\"/codex\" role=\"search\"><label>Search all sections <input type=\"search\" name=\"q\" value=\""
                + escaped(words) + "\"></label><button>Search</button></form>");
    }

    /** A place on the page that a link can lead to. */
    static Html place(String name, String id, Html... inside) {
        return new Html("<" + name + " id=\"" + escaped(id) + "\">" + all(inside).code + "</" + name + ">");
    }

    /** The name of the one thing that a page is about, under the id by which the site knows it too. It is larger than another title. */
    static Html nameOnTop(String name) {
        return place("h1", "title", text(name));
    }

    /** "one, two and three". */
    static Html inOneSentence(List<Html> parts) {
        if (parts.size() < 2) {
            return all(parts);
        }
        Html last = parts.getLast();
        String others = parts.stream().limit(parts.size() - 1L).map(Html::code).collect(joining(", "));
        return all(new Html(others), text(" and "), last);
    }

    boolean isEmpty() {
        return code.isEmpty();
    }

    private static String escaped(String words) {
        return HtmlUtils.htmlEscape(words, "UTF-8");
    }
}
