package ewshop.seo;

import static org.assertj.core.api.Assertions.assertThat;

import ewshop.application.codex.Codex;
import ewshop.application.codex.Entry;
import ewshop.application.codex.Owner;
import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.Amount;
import ewshop.domain.GameData;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.domain.codex.AsTheGameHasIt.OutOfDate;
import ewshop.domain.codex.Status;
import ewshop.gamefile.GameFile;
import ewshop.testing.TestGameFile;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.IntStream;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What stands on the page of one thing, and what a search shows of it. */
class EntryPageTest {
    private static final Pattern TAGS = Pattern.compile("<[^>]*>");

    private final GameData game = GameFile.read(TestGameFile.create());
    private final Codex codex = Codex.of(game);
    private final Addresses addresses = new Addresses(game, AddressesTest.oldAddresses());
    private final AllFacts facts = new AllFacts(game, addresses);
    private final EntryPage pages = new EntryPage(addresses, facts, game.codex().statuses(),
            new GameWords(addresses, game.codex().drafts()), 321);

    private String page(String key) {
        return pages.of(entry(key)).code();
    }

    private Entry entry(String key) {
        return codex.find(key).orElseThrow();
    }

    private SearchResult result(Entry entry) {
        return SearchResult.of(entry, facts.of(entry));
    }

    private boolean isThin(Entry entry) {
        return ThinPages.isThin(entry, facts.of(entry));
    }

    /** Without its tags. */
    private String words(String key) {
        return TAGS.matcher(page(key)).replaceAll(" ").replaceAll("\\s+", " ").strip();
    }

    /** Nothing is known about it but its name. */
    private Entry.EntryBuilder rope() {
        return entry("Rule_Fog").toBuilder().ref(new Ref(Kind.TECHNOLOGY, "Tech_Knot", "Rope & <Knot>")).ruleOfBattle(false);
    }

    private static List<Piece> text(String words) {
        return List.of(new Piece(Optional.of(words), Optional.empty(), Optional.empty(), false, false));
    }

    @Test
    void theWayInStandsFirstThenTheAnswerThenTheOthers() {
        assertThat(words("Status_Dazzled")).startsWith("Negative status · on a Unit, in battle Dazzled Open in the Codex Search every word, ability and status"
                        + " While dazzled: −2 Range It ends with the Battle Round. Shaded makes immune.")
                .containsSubsequence("Source Sudden Flash when attacking: on the target; when defending: on enemy Units beside it, for the Battle Round Units Spark",
                        "Spread by Only from a Unit that has it already. Sudden Flash on enemy Units beside the target",
                        "Removed by Hand Mirror from itself and friendly Units beside it Units Drifter",
                        "Conflicts Overridden by Dazzled, badly");
        assertThat(page("Status_Dazzled")).startsWith("<header><p class=\"kicker\"><a href=\"/encyclopedia/bonuses\">Negative status · on a Unit, in battle</a></p>"
                + "<h1 id=\"title\">Dazzled</h1></header><p class=\"way-in\">").contains("<a href=\"/encyclopedia/units/spark/unit-spark\">Spark</a>");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Unit_Beacon         | /units?open=Unit_Beacon         | Open in Units     | Compare it with all 321 units",
            "Hero_Ember          | /heroes?open=Hero_Ember         | Open in Heroes    | Compare all heroes, skills and equipment",
            "Ability_Swing       | /heroes?open=Skill_Swing        | Open in Heroes    | Compare all heroes, skills and equipment",
            "District_Post       | /cities?open=District_Post      | Open in Cities    | See what else helps your City",
            "GameDust            | /codex?view=entry&amp;entry=GameDust | Open in the Codex | Search every word, ability and status",
            "Notable_Elder_Marsh | /factions/Minor_Marsh#gets      | Open in Factions  | See what else comes with this minor faction"})
    void theButtonOpensItWhereTheSiteHasIt(String key, String address, String button, String reason) {
        assertThat(page(key)).contains("</header><p class=\"way-in\"><a class=\"button\" href=\"" + address + "\">" + button + "</a><small>" + reason + "</small></p>");
    }

    @Test
    void whatTheGameDoesNotSayIsSaidToBeUnknown() {
        assertThat(words("Status_Forgotten")).contains("Duration: Not known.",
                "Source Nothing in the game&#39;s files gives it. Either the game sets it itself, or it is not used.");
        assertThat(words("Ability_Lost")).contains("No description",
                "Owners Not known. Something in the game&#39;s files names it, and they do not say how a player comes by it.");
        assertThat(words("Status_Dazzled_2")).contains("Not known: the game&#39;s own text is a draft.").doesNotContain("40 lamps", "No description");
        assertThat(words("Ability_Lost")).contains("Dazzled, badly on the target, until the Battle ends Not known: the game&#39;s own text is a draft.");
        Entry shift = entry("Status_Night_Shift").toBuilder().broughtBy(Optional.empty()).build();
        assertThat(pages.of(shift).code()).contains("<h2>Source</h2><p>Some Monsoons give it to the armies of Minor Factions.</p>");
        var byARule = new Status(Status.On.EMPIRE, false, true, Optional.empty(), false, Optional.empty(), true, false, Optional.empty(), Optional.empty());
        assertThat(pages.of(shift.toBuilder().status(Optional.of(byARule)).build()).code())
                .contains("<h2>Source</h2><p>Set by a rule of the game.</p>");
    }

    @Test
    void whatTheGameSaysOtherwiseIsStillTold() {
        Entry entry = rope().alsoCalled(Optional.of("The game also calls it: Cord."))
                .outOfDate(Optional.of(new OutOfDate("The game's glossary, out of date", text("Only one end.")))).build();

        assertThat(pages.of(entry).code()).contains("</h1><p class=\"muted\">The game also calls it: Cord.</p>")
                .contains("<h2>The game&#39;s glossary, out of date</h2><p class=\"muted\">Only one end.</p>");
    }

    @Test
    void aCauseSaysWhatHasToBeSoAndWhoHasIt() {
        Entry status = entry("Status_Night_Shift").toBuilder().broughtBy(Optional.of(List.of(
                cause(new Ref(Kind.QUEST, "Quest_Rope", "Pull"), Optional.of("Together"), 2, false, List.of()),
                cause(new Ref(Kind.TRAIT, "Trait_Rope", "Holders"), Optional.empty(), 5, true, List.of(new Ref(Kind.UNIT, "Unit_Spark", "Spark")))))).build();

        assertThat(TAGS.matcher(pages.of(status).code()).replaceAll("")).contains("Pull (“Together”, 2 turns)",
                "Holders (Spark, until removed)", "In quotes: the choice that gives it.");
    }

    private static Entry.Cause cause(Ref by, Optional<String> answer, int turns, boolean forGood, List<Ref> who) {
        return new Entry.Cause(by, answer, Optional.empty(), Optional.empty(), Optional.empty(), Optional.empty(), Optional.of(turns), forGood, false,
                Optional.of(who.stream().map(one -> Owner.of(one, Optional.empty())).toList()).filter(all -> !all.isEmpty()), Optional.empty(), false);
    }

    /** On the page, and in what a search shows. */
    @Test
    void whoHasAnEffectInTheCouncilWithoutAPageIsSaid() {
        assertThat(words("Council_Oil")).contains("can have it from Era 1 on, but only in an empire with their affinity.",
                "A random Notable can have it from Era 3 on.", "The Slipperer has it, a Hero from the quest Afraid of the Dark (answer “Light a candle”).");
        assertThat(words("Council_Oil")).contains("Kind of Councilor: Keeper of the Oil");
        assertThat(page("Council_Oil")).contains("<h2>Owners <small>5</small></h2>",
                "<p>A random Notable of the <a href=\"/factions/Faction_Owl\">Owl Court</a> can have it");

        Entry candle = entry("Council_Candle").toBuilder().whoHas(Optional.empty()).effects(entry("Council_Candle").effects().map(all -> all.subList(0, 1))).build();
        assertThat(result(candle).description()).contains(" A random Notable can have it from Era 2 on, but not one of the Owl Court");
        assertThat(isThin(candle)).isFalse();
        assertThat(isThin(candle.toBuilder().council(Optional.empty()).build())).isTrue();
    }

    @Test
    void anotherOfTheSameNameSaysWhatIsDifferentAboutIt() {
        var army = Entry.Same.builder().ref(new Ref(Kind.STATUS, "Status_Night_Shift", "Night Shift")).on(Optional.of(Status.On.UNIT)).inBattle(true)
                .faction(Optional.empty()).says(Optional.empty()).saysNothingElse(true).broughtBy(Optional.empty()).origin(Optional.empty())
                .whoHas(Optional.of(List.of(new Ref(Kind.UNIT, "Unit_Spark", "Spark")))).build();
        String page = pages.of(entry("Status_Dazzled").toBuilder().sameName(Optional.of(List.of(army))).build()).code();

        assertThat(TAGS.matcher(page).replaceAll("")).contains("Same nameStatus on a Unit, in battleThe game says the same about it.Owners: Spark");
    }

    @Test
    void aUnitOfTheSameNameIsToldByItsFactionAloneAndASecondOneThatSaysTheSameNotAtAll() {
        var unit = Entry.Same.builder().ref(new Ref(Kind.UNIT, "Unit_Rope", "Beacon")).faction(Optional.of(new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk")))
                .on(Optional.empty()).says(Optional.of(List.of(new EffectLine(text("+62 Health"), false, Optional.empty())))).whoHas(Optional.empty())
                .broughtBy(Optional.empty()).origin(Optional.empty()).build();
        var twin = Entry.Same.builder().ref(new Ref(Kind.ACTION, "Action_Second", "Pull")).faction(Optional.empty()).on(Optional.empty())
                .says(Optional.empty()).saysNothingElse(true).whoHas(Optional.empty()).broughtBy(Optional.empty()).origin(Optional.empty()).build();
        Entry beacon = entry("Unit_Beacon").toBuilder().sameName(Optional.of(List.of(unit))).build();
        Entry pull = rope().ref(new Ref(Kind.FACTION_ACTION, "Action_First", "Pull")).sameName(Optional.of(List.of(twin))).build();

        assertThat(TAGS.matcher(pages.of(beacon).code()).replaceAll(" ")).containsPattern("Same name +Unit +Reed Folk +Costs more")
                .doesNotContain("+62 Health");
        assertThat(pages.of(pull).code()).doesNotContain("Same name");
    }

    @Test
    void whatDependsOnItStandsUnderItsConditionAndWhatItKeepsAwayBesides() {
        assertThat(words("Status_Dazzled_2")).contains("Interactions If the target has the status Dazzled, badly: Unkind Word");
        assertThat(words("Trait_Reed_Flattery")).contains("Exclusive with Treaties Polite Nod");
    }

    @Test
    void aPartWithoutAnythingInItIsNotThere() {
        assertThat(pages.of(rope().lore(Optional.of(text("Long ago"))).build()).code()).doesNotContain("says", "<section>")
                .contains("</header><p class=\"way-in\">", "<p class=\"lore\">Long ago</p>");
    }

    @Test
    void whatTheGameSaysIsNeverATag() {
        Entry entry = rope().text(Optional.of(text("Ties <b>two</b> & more"))).build();

        assertThat(pages.of(entry).code()).contains("<h1 id=\"title\">Rope &amp; &lt;Knot&gt;</h1>", "Ties &lt;b&gt;two&lt;/b&gt; &amp; more").doesNotContain("<b>", "<Knot>");
    }

    @Test
    void aWrongAmountIsCorrectedAndAnOpenOneCompleted() {
        var wrong = new EffectLine(text("+1 Hold"), false, Optional.of(new Amount(Optional.of("Hold"), "-3 per Wit")));
        var open = new EffectLine(text("When pulling:"), false, Optional.of(new Amount(Optional.empty(), "2 per Wit", true)));

        assertThat(pages.of(rope().effects(Optional.of(List.of(wrong, open))).build()).code())
                .contains("<li>Hold: −3 per Wit<small class=\"note\">The game&#39;s tooltip says: +1 Hold</small></li>", "<li>When pulling: 2 per Wit</li>",
                        "This amount comes from the game&#39;s own rules; not yet seen in play.");
    }

    @Test
    void whatOnlyTheTextPromisesStandsApartFromWhatTheRulesRuleOut() {
        List<EffectLine> never = List.of(new EffectLine(text("Can pull again"), false, Optional.empty()),
                new EffectLine(text("When pulling:"), false, Optional.empty()).ofNoEffect(),
                new EffectLine(text("Applies Knotted"), true, Optional.empty()).ofNoEffect());

        assertThat(pages.of(rope().never(Optional.of(never)).build()).code()).contains(
                "By the game&#39;s rules this never happens:<ul><li>Can pull again</li></ul>",
                "The game&#39;s text says “When pulling: Applies Knotted”; its data has no such effect.");
    }

    @Test
    void namesThatTheGameTellsApartOnlyByTheirIconsGetACommaBetweenThem() {
        Stream<Piece> yields = Stream.of("\u00a0Bread ", "\u00a0Warm Soup ", "\u00a0Songs per Lamp")
                .map(words -> new Piece(Optional.of(words), Optional.of("Icon"), Optional.empty(), false, false));
        List<Piece> line = Stream.concat(text("+1").stream(), yields).toList();

        assertThat(GameWords.plain(line)).isEqualTo("+1 Bread, Warm Soup, Songs per Lamp");
    }

    @Test
    void thingsOfOneNameStandOnceAndALongListOpensWithAPress() {
        var names = IntStream.rangeClosed(1, 9).mapToObj(i -> new Owner(Kind.UNIT, "Unit_" + i, "Moth " + Math.max(i, 2), Optional.empty())).toList();

        assertThat(pages.of(rope().ref(new Ref(Kind.ABILITY, "Ability_Rope", "Rope")).whoHas(Optional.of(names)).build()).code())
                .contains("<h2>Owners <small>9</small></h2>", ">Moth 2</a><span class=\"muted\"> (2)</span>, ",
                        ">Moth 7</a> and <details><summary>2 more</summary> <a href=\"/encyclopedia/units/moth-8/unit-8\">Moth 8</a> and <a ");
    }

    /** The names of Units mostly say it. */
    @Test
    void aSkillAndATraitOfTheSameNameSayWhoseTheyAre() {
        Optional<Ref> reeds = Optional.of(new Ref(Kind.MAJOR_FACTION, "Faction_Reed", "Reed Folk"));
        List<Owner> who = Stream.of(Kind.HERO_SKILL, Kind.TRAIT, Kind.UNIT).map(kind -> new Owner(kind, "Rope_" + kind, "Rope", reeds)).toList();

        assertThat(TAGS.matcher(pages.of(rope().ref(new Ref(Kind.ABILITY, "Ability_Rope", "Rope")).whoHas(Optional.of(who)).build()).code()).replaceAll(""))
                .contains("A Hero&#39;s skill (Reed Folk)", "A Trait (Reed Folk)", "A Unit").doesNotContain("A Unit (");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Status_Dazzled | Dazzled · Status            | Negative Status: While dazzled: −2 Range. Brought by Sudden Flash.",
            "Ability_Flash  | Sudden Flash · Ability      | Dazzles its target. Owners: Spark.",
            "Ability_Swing  | Lantern Swing · Hero Skill  | When swinging: Gives Flames to everybody near: 2 per Patience + 1 per Wit. Works once per Night.",
            "GameDust       | Copper explained            | Swept up by every wick.",
            "Status_Shaded  | Shaded · Status             | Shaded in Endless Legend 2: Status, on a Unit, in battle. Brought by Wide Hat."})
    void aSearchShowsItsNameFirstAndWhatItDoes(String key, String title, String description) {
        assertThat(result(entry(key))).isEqualTo(new SearchResult(title + " | Endless Legend 2", description));
    }

    @Test
    void aLongDescriptionIsCutAtAWordAndALongTitleOfAStatusLosesItsKind() {
        String words = "Everybody who holds the rope ".repeat(9);
        Entry status = entry("Status_Dazzled").toBuilder().ref(new Ref(Kind.STATUS, "Status_Rope", "Holding on to the end of a rope in the wind"))
                .effects(Optional.of(List.of(new EffectLine(text(words), false, Optional.empty())))).build();

        assertThat(result(status).description()).hasSizeBetween(140, 155).matches("Negative Status: Everybody .*\\w…");
        assertThat(result(status).title()).isEqualTo("Holding on to the end of a rope in the wind | Endless Legend 2");
    }

    private static EffectLine line(String words) {
        return new EffectLine(text(words), false, Optional.empty());
    }

    private static Entry.Same sameName(Kind kind, String says) {
        return Entry.Same.builder().ref(new Ref(kind, "Other_Rope", "Rope")).faction(Optional.empty()).on(Optional.empty()).says(Optional.of(List.of(line(says))))
                .whoHas(Optional.empty()).broughtBy(Optional.empty()).origin(Optional.empty()).build();
    }

    private String description(Kind kind, String text, List<String> lines, Entry.Same... others) {
        Status status = entry("Status_Dazzled").status().orElseThrow();
        return SearchResult.of(rope().ref(new Ref(kind, "Rope", "Rope")).status(Optional.of(status).filter(_ -> kind == Kind.STATUS))
                .text(Optional.ofNullable(text).map(EntryPageTest::text)).effects(Optional.of(lines.stream().map(EntryPageTest::line).toList()))
                .sameName(Optional.of(List.of(others))).build(), Facts.NONE).description();
    }

    @Test
    void aFormulaStandsOnThePageAndNotInASearch() {
        String formula = "+(level of the Rope × Knots for each level) Hold";
        Entry.Same word = sameName(Kind.TERM, "A Rope is a long thing. Some are longer.");

        assertThat(description(Kind.STATUS, "This Lamp is on a Rope.", List.of("Hold ×(1 + Knots ÷ 2)"))).isEqualTo("Negative Status: This Lamp is on a Rope.");
        assertThat(description(Kind.STATUS, "This Lamp is on a Rope.", List.of("-(5 - what helps) Hold"), word)).isEqualTo("Negative Status: A Rope is a long thing.");
        assertThat(description(Kind.DISTRICT, null, List.of(formula, "+3 Light"), sameName(Kind.TRAIT, "+1 Hold per Rope Level on Long Ropes")))
                .isEqualTo("+1 Hold per Rope Level. +3 Light.");
        assertThat(description(Kind.DISTRICT, null, List.of(), word)).isEqualTo("A Rope is a long thing.");
        assertThat(description(Kind.TRAIT, "They tie.", List.of(formula))).isEqualTo("They tie.");
        assertThat(description(Kind.TRAIT, "They tie.", List.of("Hold ×0.5", "+3 Light (each)"), word)).isEqualTo("Hold ×0.5. +3 Light (each).");
    }

    @Test
    void theTextOfAStatusStandsBeforeItsNumbersButNeverInsteadOfThem() {
        assertThat(description(Kind.STATUS, "This Lamp is on a Rope.", List.of("+3 Light"))).isEqualTo("Negative Status: This Lamp is on a Rope. +3 Light.");
        assertThat(description(Kind.STATUS, "This Lamp is on a Rope. ".repeat(8), List.of("+3 Light"))).isEqualTo("Negative Status: +3 Light.");
    }

    @Test
    void aPageIsThinWithAtMostOneLineAndNobodyElseOnIt() {
        assertThat(isThin(entry("Rule_Fog"))).isTrue();
        assertThat(isThin(rope().text(Optional.of(text("Holds."))).build())).isTrue();
        assertThat(isThin(rope().text(Optional.of(text("Holds. Until it does not."))).build())).isFalse();
        assertThat(isThin(rope().text(Optional.of(text("Allows you to climb up."))).build())).isFalse();
        assertThat(isThin(rope().text(Optional.of(text("Adds 5 Climbing on Moths"))).build())).isTrue();
        assertThat(isThin(rope().text(Optional.of(text("−10 Fog on every Lamp"))).build())).isTrue();
        assertThat(isThin(entry("Status_Dazzled"))).isFalse();
        assertThat(isThin(entry("GameDust"))).isFalse();
    }
}
