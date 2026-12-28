package ewshop.encyclopedia;

import static java.util.stream.Collectors.joining;

import ewshop.core.OldAddress;
import ewshop.core.OldAddress.Lost;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.springframework.web.util.HtmlUtils;

/** What a visitor reads where nothing stands any more, or never did. Without a look of its own so far. */
record MissingPage(String title, String heading, String text, List<Button> buttons) {
    private static final Button CODEX = new Button("Open the Codex", "/codex");

    record Button(String text, String address) {
        static Button search(String name) {
            return new Button("Search for \"" + name + "\"", Addresses.address("/codex?q={name}", name));
        }

        /** The page of the site that has the list of this kind. */
        static Button list(String list) {
            return switch (list) {
                case "districts" -> new Button("Open Cities", "/cities?view=districts");
                case "heroes" -> new Button("Open Heroes", "/heroes");
                case "improvements" -> new Button("Open Cities", "/cities");
                case "units" -> new Button("Open Units", "/units");
                default -> CODEX;
            };
        }

        String html() {
            return "<a href=\"%s\">%s</a>".formatted(HtmlUtils.htmlEscape(address), HtmlUtils.htmlEscape(text));
        }
    }

    /** @param list the kind in its address */
    static MissingPage gone(OldAddress old, String list, String version) {
        return old.lost().map(lost -> lost(lost, list, "Endless Legend 2, version " + version)).orElseGet(() ->
                new MissingPage("Page gone", "This page is gone", "It was about something that has no name in the game.", List.of(CODEX)));
    }

    private static MissingPage lost(Lost lost, String list, String game) {
        String heading = lost.name() + (lost.stillInTheGame() ? " has no page any more" : " is not in the game any more");
        String text = lost.stillInTheGame() ? "The name is still in " + game + "." : "Nobody can get it in " + game + ".";
        return new MissingPage("Page gone", heading, text, List.of(Button.search(lost.name()), Button.list(list)));
    }

    /** @param name what the address seems to be about */
    static MissingPage neverThere(Optional<String> name) {
        return new MissingPage("Page not found", "There is no page here", "The address may have a slip in it.",
                Stream.concat(name.map(Button::search).stream(), Stream.of(CODEX)).toList());
    }

    String html() {
        return """
                <!doctype html>
                <html lang="en">
                <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <meta name="robots" content="noindex">
                <meta name="color-scheme" content="dark">
                <title>%s | Endless Legend 2</title>
                </head>
                <body>
                <main>
                <h1>%s</h1>
                <p>%s</p>
                <p>%s</p>
                </main>
                </body>
                </html>
                """.formatted(title, HtmlUtils.htmlEscape(heading), HtmlUtils.htmlEscape(text), buttons.stream().map(Button::html).collect(joining(" ")));
    }
}
