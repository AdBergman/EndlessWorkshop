package ewshop.encyclopedia;

import java.util.List;
import java.util.stream.Stream;

/** What the parts of a page are made of. One without anything in it is not there. */
final class Parts {
    private Parts() {}

    /** @param count stands beside the title when it is more than one */
    static Html part(String title, int count, Html... inside) {
        Html content = Html.all(inside);
        if (content.isEmpty()) {
            return Html.NOTHING;
        }
        Html number = count > 1 ? Html.all(Html.text(" "), Html.tag("small", Html.text(String.valueOf(count)))) : Html.NOTHING;
        return Html.tag("section", Html.tag("h2", Html.text(title), number), content);
    }

    static Html rows(List<Html> rows) {
        return rows.isEmpty() ? Html.NOTHING : Html.styled("ul", "rows", Html.all(rows));
    }

    /** @param how a few words under the name; can be empty */
    static Html row(Html name, String how, Html about) {
        return Html.tag("li", Html.tag("div", name, how.isEmpty() ? Html.NOTHING : Html.tag("small", Html.text(how))), Html.tag("div", about));
    }

    static Html pairs(List<Html> pairs) {
        Html all = Html.all(pairs);
        return all.isEmpty() ? Html.NOTHING : Html.styled("dl", "kinds", all);
    }

    static Html pairs(Html... pairs) {
        return pairs(List.of(pairs));
    }

    /** A word, and beside it what belongs to it. */
    static Html pair(String word, Html... about) {
        return Stream.of(about).allMatch(Html::isEmpty) ? Html.NOTHING : Html.tag("div", Html.tag("dt", Html.text(word)), Html.tag("dd", about));
    }
}
