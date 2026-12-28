package ewshop.atelier;

import static java.util.function.Predicate.not;

import ewshop.atelier.Conditions.Condition;
import ewshop.atelier.TalkPage.OnlyFor;
import ewshop.atelier.TalkPage.OnlyWith;
import ewshop.core.EffectLine;
import ewshop.core.Ref;
import ewshop.core.quest.Page;
import ewshop.core.quest.Page.InTheSameGame;
import ewshop.core.quest.Page.OnlyIf;
import ewshop.core.quest.Page.Role;
import ewshop.core.quest.Page.Speaker;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** Reads the talks of quests and events. */
final class TalkReader {
    private static final String NARRATOR = "narrator";
    private static final String WITH_THE_BUTTONS = "choice";
    private static final String THE_PAGE_NEEDS = " the page needs";
    /** A shorter sentence needs the one before it, so that somebody finds his own window again. */
    private static final int WORDS_OF_A_QUESTION = 8;

    private static final Map<String, Role> ROLES = Map.of("leader", Role.LEADER, "faction", Role.OTHER_LEADER, "minorFaction", Role.MINOR_FACTION,
            "hero", Role.HERO, "startingHero", Role.STARTING_HERO, "notable", Role.NOTABLE, "councilor", Role.COUNCILOR);

    private final Catalogue catalogue;
    private final SpokenTexts texts;

    TalkReader(Catalogue catalogue, SpokenTexts texts) {
        this.catalogue = catalogue;
        this.texts = texts;
    }

    /** Without the pages that nobody ever sees, and without those that the game has not finished. */
    List<Page> read(Map<String, Optional<List<TalkPage>>> talks, @Nullable String name) {
        List<TalkPage> all = pages(talks, name);
        List<TalkPage> seen = seen(all);
        return seen.stream().map(page -> page(page, all, seen)).toList();
    }

    private static List<TalkPage> pages(Map<String, Optional<List<TalkPage>>> talks, @Nullable String name) {
        return name == null ? List.of() : talks.getOrDefault(name, Optional.empty()).orElse(List.of());
    }

    private List<TalkPage> seen(List<TalkPage> all) {
        return all.stream().filter(page -> !Conditions.isNever(page.onlyIf()) && texts.read(page.key()).isPresent()).toList();
    }

    /** What is said when the buttons appear: what everybody hears, or else what nearly everybody does. */
    List<Page> question(Map<String, Optional<List<TalkPage>>> talks, @Nullable String name) {
        List<Page> pages = read(talks, name);
        if (pages.isEmpty()) {
            return List.of();
        }
        List<TalkPage> seen = seen(pages(talks, name));
        List<Integer> withButtons = IntStream.range(0, pages.size())
                .filter(index -> seen.get(index).kind().equals(WITH_THE_BUTTONS)).boxed().toList();
        int last = lastOf(withButtons, index -> isForEverybody(pages.get(index)))
                .or(() -> lastOf(withButtons, index -> pages.get(index).onlyFor().isEmpty())).or(() -> lastOf(withButtons, _ -> true))
                .orElse(pages.size() - 1);
        boolean isShort = EffectLine.words(pages.get(last).text()).split(" ").length < WORDS_OF_A_QUESTION;
        return pages.subList(isShort ? Math.max(0, last - 1) : last, last + 1).stream().map(Page::byItself).toList();
    }

    private static Optional<Integer> lastOf(List<Integer> pages, Predicate<Integer> which) {
        return pages.reversed().stream().filter(which).findFirst();
    }

    private static boolean isForEverybody(Page page) {
        return page.onlyFor().isEmpty() && page.notFor().isEmpty() && page.onlyWith().isEmpty() && page.onlyIf().isEmpty();
    }

    private Page page(TalkPage page, List<TalkPage> all, List<TalkPage> seen) {
        List<Integer> insteadOf = Stream.ofNullable(page.otherForms()).flatMap(List::stream)
                .map(number -> seen.indexOf(all.get(number - 1))).filter(index -> index >= 0).toList();
        List<Condition> conditions = Conditions.of(page.onlyIf());
        return new Page(speaker(page), texts.read(page.key()).orElseThrow(), factions(page, false), factions(page, true),
                Stream.ofNullable(page.onlyWith()).flatMap(List::stream).map(this::inTheSameGame).toList(),
                conditions.isEmpty() ? Optional.empty() : Optional.of(new OnlyIf(wordsOf(conditions))), insteadOf);
    }

    /** Whom a page is about, a player sees. Of a territory or an empire that it needs he does not know which one it is. */
    private static Optional<String> wordsOf(List<Condition> conditions) {
        List<String> known = conditions.stream().filter(not(Condition::isAMark)).map(Condition::plain)
                .map(plain -> plain.replaceAll("the (\\w+) of yours" + THE_PAGE_NEEDS, "your $1").replace("Hero" + THE_PAGE_NEEDS, "Hero"))
                .filter(plain -> !plain.contains(THE_PAGE_NEEDS)).toList();
        return known.isEmpty() ? Optional.empty() : Optional.of(String.join(" and ", known));
    }

    private InTheSameGame inTheSameGame(OnlyWith with) {
        if (with.absent()) {
            throw new IllegalStateException("has a page that waits for any faction but one, and the site has no words for that");
        }
        return new InTheSameGame(catalogue.withKey(with.faction()), with.other());
    }

    private Speaker speaker(TalkPage page) {
        if (page.speaker() == null || page.side().equals(NARRATOR)) {
            return new Speaker(Role.NARRATOR, Optional.empty());
        }
        String dependsOn = page.speaker().dependsOn();
        return new Speaker(dependsOn == null ? Role.PERSON : Json.word(ROLES, dependsOn), texts.plain(page.speaker().name()));
    }

    private List<Ref> factions(TalkPage page, boolean absent) {
        return Stream.ofNullable(page.onlyFor()).flatMap(List::stream).filter(one -> one.absent() == absent).map(OnlyFor::faction)
                .map(catalogue::withKey).toList();
    }
}
