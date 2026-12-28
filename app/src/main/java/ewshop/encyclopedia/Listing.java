package ewshop.encyclopedia;

import static ewshop.encyclopedia.Section.CITIES;
import static ewshop.encyclopedia.Section.CODEX;
import static ewshop.encyclopedia.Section.FACTIONS;
import static ewshop.encyclopedia.Section.HEROES;
import static ewshop.encyclopedia.Section.QUESTS;
import static ewshop.encyclopedia.Section.TECHNOLOGIES;
import static ewshop.encyclopedia.Section.UNITS;

import ewshop.core.Kind;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

/** The lists of the encyclopedia. The old one had two or three kinds in one sometimes, and their words in the addresses are still its words. */
enum Listing {
    ABILITIES("abilities", "Abilities", CODEX, "/codex?view=effects&kind=ability", Kind.ABILITY),
    ACTIONS("actions", "Actions", CODEX, Kind.ACTION, Kind.CONSTRUCTION_ACTION, Kind.FACTION_ACTION),
    COMPANION_EFFECTS("partnereffects", "Companion effects", CODEX, Kind.PARTNER_EFFECT),
    COUNCIL_EFFECTS("counciloreffects", "Council effects", CODEX, Kind.COUNCILOR_EFFECT),
    DISTRICTS("districts", "Districts", CITIES, "/cities?view=districts", Kind.DISTRICT),
    EQUIPMENT("equipment", "Equipment", HEROES, "/heroes?view=equipment", Kind.EQUIPMENT),
    EXTRACTORS("extractors", "Extractors", CITIES, "/cities?view=resources", Kind.EXTRACTOR),
    FACTIONS_OF_PLAYERS("factions", "Factions", FACTIONS, Kind.MAJOR_FACTION),
    GOALS("victoryconditions", "Goals of the paths", CODEX, "/codex?view=winning", Kind.VICTORY_CONDITION),
    HEROES_OF_THE_GAME("heroes", "Heroes", HEROES, Kind.HERO),
    IMPROVEMENTS("improvements", "Improvements", CITIES, Kind.IMPROVEMENT),
    MINOR_FACTIONS("minorfactions", "Minor factions", FACTIONS, "/factions?view=minor", Kind.MINOR_FACTION),
    NATURAL_WONDERS("naturalwonders", "Natural wonders", CODEX, Kind.NATURAL_WONDER),
    NOTABLES("councilors", "Notables", CODEX, Kind.NOTABLE),
    PATHS("victorypaths", "Paths to victory", CODEX, "/codex?view=winning", Kind.VICTORY_PATH),
    POPULATIONS("populations", "Populations", CODEX, Kind.POPULATION),
    QUESTS_OF_THE_GAME("quests", "Quests", QUESTS, Kind.QUEST),
    RESOURCES("resources", "Resources", CITIES, "/cities?view=resources", Kind.RESOURCE),
    STATUSES("bonuses", "Statuses and price changes", CODEX, "/codex?view=effects&kind=status", Kind.STATUS, Kind.COST_MODIFIER),
    TECHNOLOGIES_OF_THE_GAME("tech", "Technologies", TECHNOLOGIES, Kind.TECHNOLOGY),
    TRAITS("traits", "Traits", CODEX, Kind.TRAIT),
    TREATIES("diplomatictreaties", "Treaties", FACTIONS, "/factions?view=treaties", Kind.TREATY),
    UNITS_OF_THE_GAME("units", "Units", UNITS, Kind.UNIT),
    /** The only one that the old encyclopedia did not have. */
    WORDS("words", "Words", CODEX, "/codex?view=words", Kind.TERM);

    /** These have a whole page on the site, and so none here. The others are a row in a list there. */
    private static final Set<Listing> ON_THE_SITE = Set.of(FACTIONS_OF_PLAYERS, MINOR_FACTIONS, QUESTS_OF_THE_GAME);

    /** What stands for it in an address. */
    final String word;
    final String title;
    final Section section;
    /** Where the site has the same list. */
    final String onTheSite;
    final Set<Kind> kinds;

    Listing(String word, String title, Section section, Kind... kinds) {
        this(word, title, section, section.address, kinds);
    }

    Listing(String word, String title, Section section, String onTheSite, Kind... kinds) {
        this.word = word;
        this.title = title;
        this.section = section;
        this.onTheSite = onTheSite;
        this.kinds = Set.of(kinds);
    }

    /** Empty for a kind that has no page here and never had one, such as a deed. */
    static Optional<Listing> of(Kind kind) {
        return Stream.of(values()).filter(listing -> listing.kinds.contains(kind)).findFirst();
    }

    static Optional<Listing> of(String word) {
        return Stream.of(values()).filter(listing -> listing.word.equals(word)).findFirst();
    }

    boolean isHere() {
        return !ON_THE_SITE.contains(this);
    }

    String address() {
        return isHere() ? Addresses.ENCYCLOPEDIA + "/" + word : onTheSite;
    }
}
