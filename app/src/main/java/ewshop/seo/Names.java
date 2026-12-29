package ewshop.seo;

import ewshop.application.codex.Owner;
import ewshop.application.heading.KindNames;
import ewshop.domain.InWords;
import ewshop.domain.Kind;
import ewshop.domain.Ref;
import static java.util.stream.Collectors.groupingBy;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Names as links. Things that are called the same stand there once with their number, and the link leads to the first. */
record Names(Addresses addresses) {
    static final int MOST = 6;
    private static final Set<Kind> OF_A_FACTION = Set.of(Kind.HERO_SKILL, Kind.TRAIT);

    /** @param note what has to be so; can be empty */
    record Named(Ref ref, String note) {
        static List<Named> all(List<Ref> refs) {
            return refs.stream().map(ref -> new Named(ref, "")).toList();
        }

        /** "A Hero's skill" and "A Trait" do not say whose. Of the rest, the page says it. */
        static List<Named> having(List<Owner> owners) {
            return owners.stream().map(owner -> new Named(owner.ref(), owner.faction().filter(_ -> OF_A_FACTION.contains(owner.kind())).map(Ref::name).orElse("")))
                    .toList();
        }
    }

    private record SameName(Kind kind, String name) {}

    /** One line for each kind. */
    Html byKind(List<Named> things) {
        return byKind(things, "", MOST);
    }

    /**
     * @param of   the name of what they have or bring. A single one that is called the same is said by its kind
     * @param most so many of a kind stand there, and the rest opens with a press
     */
    Html byKind(List<Named> things, String of, int most) {
        var kinds = things.stream().collect(groupingBy(thing -> thing.ref.kind(), LinkedHashMap::new, Collectors.toList()));
        return Html.styled("dl", "kinds", Html.all(kinds.entrySet().stream().map(kind -> {
            List<List<Named>> names = byName(kind.getValue());
            boolean calledTheSame = names.size() == 1 && names.getFirst().getFirst().ref.name().equals(of);
            Html line = calledTheSame ? link(names.getFirst(), KindNames.aThingOf(kind.getKey())) : line(names, most);
            return Html.tag("div", Html.tag("dt", Html.text(KindNames.of(kind.getKey()).all())), Html.tag("dd", line));
        }).toList()));
    }

    Html inOneLine(List<Ref> things) {
        return withNotes(Named.all(things));
    }

    /** Two of the same name stand there apart when their notes are not the same. */
    Html withNotes(List<Named> things) {
        var same = things.stream().collect(groupingBy(thing -> Map.entry(new SameName(thing.ref.kind(), thing.ref.name()), thing.note),
                LinkedHashMap::new, Collectors.toList()));
        return line(List.copyOf(same.values()), MOST);
    }

    private static List<List<Named>> byName(List<Named> things) {
        return List.copyOf(things.stream().collect(groupingBy(thing -> new SameName(thing.ref.kind(), thing.ref.name()), LinkedHashMap::new,
                Collectors.toList())).values());
    }

    private Html line(List<List<Named>> names, int most) {
        List<Html> links = names.stream().map(same -> link(same, same.getFirst().ref.name())).toList();
        // For a single name more a press would take longer than reading it.
        if (links.size() <= most + 1) {
            return Html.inOneSentence(links);
        }
        Html rest = Html.tag("details", Html.tag("summary", Html.text(links.size() - most + " more")), Html.text(" "),
                Html.inOneSentence(links.subList(most, links.size())));
        return Html.inOneSentence(Stream.concat(links.stream().limit(most), Stream.of(rest)).toList());
    }

    private Html link(List<Named> same, String words) {
        long things = same.stream().map(Named::ref).distinct().count();
        var about = new ArrayList<String>();
        if (things > 1) {
            about.add(String.valueOf(things));
        }
        List<String> notes = same.stream().map(Named::note).filter(note -> !note.isEmpty()).distinct().toList();
        if (!notes.isEmpty()) {
            about.add(InWords.inOneSentence(notes, "or"));
        }
        Html link = Html.link(addresses.of(same.getFirst().ref), words);
        return about.isEmpty() ? link : Html.all(link, Html.styled("span", "muted", Html.text(" (" + String.join(", ", about) + ")")));
    }
}
