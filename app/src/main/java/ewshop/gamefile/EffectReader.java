package ewshop.gamefile;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toSet;

import ewshop.domain.EffectLine;
import ewshop.domain.EffectLine.Amount;
import ewshop.domain.Kind;
import ewshop.domain.Piece;
import ewshop.domain.Ref;
import ewshop.gamefile.Charges.Charge;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalInt;
import java.util.Set;
import java.util.function.BiPredicate;
import java.util.function.IntPredicate;
import java.util.function.Predicate;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;

/** What a thing does, in the game's own lines. They stand on the thing, on its tooltip, or on the nameless effects it applies and gives. */
final class EffectReader {
    private static final String TOOLTIPS = """
            SELECT path, value ->> '$.mapper' AS target FROM derived_fields
            WHERE field = 'displayText' AND value ->> '$.mapper' IS NOT NULL
            """;

    /** Items keep their effects in the serialized part of the record; for other kinds that part holds what they open. */
    private static final String APPLIED = """
            SELECT path, place, target FROM (
                SELECT id, from_path AS path, from_category AS category, to_path AS target,
                       substr(json_pointer, 2, instr(substr(json_pointer, 2), '/') - 1) AS place
                FROM edges WHERE proof = 'proven' AND to_path IS NOT NULL)
            WHERE place IN ('BoosterEffect', 'CostModifier', 'CostModifierOnSettlement', 'CostModifierReferences',
                            'CostModifiers', 'CouncilAppointmentCostModifiers', 'CouncilAppointmentDescriptors', 'Descriptor',
                            'DescriptorReferences', 'Descriptors', 'EffectDescritorReferences', 'ExploitationDescriptorReferences',
                            'OwnDescriptorReferences', 'OwnSynergyReferences', 'SettlementWideSynergyReferences', 'VillageDescriptorReferences',
                            'WorkerDescriptors')
               OR place = 'serializationData' AND category IN (SELECT category FROM derived_fields
                    WHERE field = 'recordKind' AND value ->> '$.kind' = 'equipment')
            ORDER BY path, id
            """;

    /** What an ability does in battle. Its record also names what its conditions ask for, and effects that never happen in the game. */
    private static final String IN_BATTLE = """
            SELECT ability.path, 'battleEffects' AS place, link.to_path AS target
            FROM derived_fields kind
            JOIN derived_fields ability ON ability.path = kind.path AND ability.field = 'battleEffects'
            JOIN json_each(ability.value, '$.groups') part
            JOIN json_each(part.value, '$.effects') effect
            JOIN derived_links link ON link.path = ability.path AND link.field = 'battleEffects'
                AND link.place LIKE '$.groups[' || part.key || '].effects[' || effect.key || '].records[%'
            WHERE kind.field = 'recordKind' AND kind.value ->> '$.kind' = 'ability' AND part.value ->> '$.never' IS NULL
                AND effect.value ->> '$.never' IS NULL
            ORDER BY ability.path, part.key, effect.key, link.place
            """;

    /**
     * What a thing gives: at once, or at a step of a population or a gauge. For some gifts of a technology, such as a choice of Heroes, the
     * game has one sentence for the whole kind. Its record is named after the effect.
     */
    private static final String GIVEN = """
            SELECT gives.path, list.value ->> '$.step' AS step,
                   coalesce(list.value ->> '$.threshold.value', list.value ->> '$.threshold.words') AS threshold,
                   rule.to_path AS rule,
                   effect.value ->> '$.effect' AS effect,
                   coalesce(texts.text, effect.value ->> '$.sentence', kind_text.text) AS text, link.to_path AS target
            FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect
            LEFT JOIN texts ON texts.text_key = effect.value ->> '$.textKey' AND texts.ordinal = 0 AND texts.unfinished = 0
            LEFT JOIN edges kind ON gives.category LIKE 'TechnologyDefinition%' AND kind.from_category = 'TechnologyUnlockUIMappers'
                AND kind.from_key = effect.value ->> '$.effect' AND kind.json_pointer = '/Description' AND kind.proof = 'proven'
            LEFT JOIN texts kind_text ON kind_text.text_key = kind.to_key AND kind_text.ordinal = 0 AND kind_text.unfinished = 0
            LEFT JOIN derived_links link ON link.path = gives.path AND link.field = 'gives'
                AND link.place LIKE '$[' || list.key || '].effects[' || effect.key || '].records[%'
            LEFT JOIN derived_links rule ON rule.path = gives.path AND rule.field = 'gives'
                AND rule.place = '$[' || list.key || '].threshold.formula'
            WHERE gives.field = 'gives' AND effect.value ->> '$.shown' IS NOT 0
            ORDER BY gives.path, list.key, effect.key, link.place
            """;

    /** What the affinity and the traits of a faction apply to its empire. */
    private static final String APPLIED_BY_TRAITS = """
            SELECT from_path AS path, 'serializationData' AS place, to_path AS target FROM edges
            WHERE proof = 'proven' AND json_pointer LIKE '/serializationData/%' AND from_path IN (
                SELECT to_path FROM edges WHERE from_category = 'FactionDefinition' AND proof = 'proven')
            ORDER BY id
            """;

    /**
     * The effects of every trait, also of one that only players choose for a faction of their own. Such a trait can stand for one of a faction
     * of the game. Then it only gives that one, and does what that one does.
     */
    private static final String BEHIND_A_TRAIT = """
            WITH own AS (
                SELECT id, from_path AS path, to_path AS target FROM edges
                WHERE proof = 'proven' AND to_path IS NOT NULL AND from_category LIKE 'FactionTrait%' AND json_pointer LIKE '/serializationData/%')
            SELECT path, 'serializationData' AS place, target FROM (
                SELECT id, path, target FROM own
                UNION SELECT own.id, link.path, own.target FROM derived_links link JOIN own ON own.path = link.to_path
                    WHERE link.field = 'gives' AND link.path LIKE 'FactionTrait%')
            ORDER BY path, id
            """;

    /** What an event gives that a trait waits for, such as Influence for a battle that was won. */
    private static final String GIVEN_AT_AN_EVENT = """
            SELECT trait.from_path AS trait, effect.value ->> '$.kind' AS kind, effect.value ->> '$.amount.words' AS amount
            FROM edges trait
            JOIN derived_fields event ON event.path = trait.to_path AND event.field = 'gives', json_each(event.value) list,
                json_each(list.value, '$.effects') effect
            WHERE event.category = 'SimulationEventEffectsDefinition' AND trait.proof = 'proven' AND trait.json_pointer LIKE '/serializationData/%'
                AND effect.value ->> '$.amount.words' IS NOT NULL
            """;

    /**
     * A trait of a custom faction can open a seat in the Council that a faction of the game gets by a quest, and the game shows what that quest
     * asks for. The trait gives the mark of the quest at once, so only the rest has to come.
     */
    private static final String OPENS_A_SEAT = """
            SELECT trait.to_path AS trait, mark.to_path AS mark, group_concat(rest.value ->> '$.plain', ' and ') AS rest
            FROM derived_fields seat
            JOIN derived_links trait ON trait.path = seat.path AND trait.field = 'seatAccess' AND trait.place LIKE '$.customFaction[%'
            JOIN derived_links mark ON mark.path = seat.path AND mark.field = 'seatAccess' AND mark.place LIKE '$.opens[%].mark',
                json_each(seat.value, '$.opens') rest
            WHERE seat.field = 'seatAccess' AND mark.place <> '$.opens[' || rest.key || '].mark'
            GROUP BY trait.to_path, mark.to_path
            """;

    private static final String HIDDEN_GIFTS = """
            SELECT gives.path FROM derived_fields gives, json_each(gives.value) list, json_each(list.value, '$.effects') effect
            WHERE gives.field = 'gives' AND effect.value ->> '$.shown' = 0
            """;

    /** The game sorts units by these, with numbers up to a million. It does not hide them; the site does. */
    private static final Set<String> WHO_LEADS_AN_ARMY = Set.of("LandLeaderPriority", "NavalLeaderPriority", "LeaderPriority");

    /** The game's tooltip of a population leaves out what it eats. Anywhere else such a line is an effect like any other. */
    private static final Set<String> WHAT_A_POPULATION_EATS = Set.of("PopulationFoodConsumption", "PopulationMoneyConsumption");
    /** "Level at most highest level" keeps one number of the game below another and names no amount. "Defense at most 0" does. */
    private static final Pattern ONE_NUMBER_AGAINST_ANOTHER = Pattern.compile(" at (most|least) [^\\d(-]");
    /** "+(((-0.25) × (the larger of 0 and Number of adjacent enemy Units - 2)) × 100)% Defense" is a sum of the game and no sentence. */
    private static final String A_WHOLE_SUM = "+(((";
    /** "-1 Dust per Dust consumption on City": what is eaten is gone. */
    private static final Pattern WHAT_IS_EATEN = Pattern.compile("^-1 (.+) per \\1 consumption");
    /** It stands over the lines of a status, and says nothing there. */
    private static final Pattern WHILE_IT_IS_ACTIVE = Pattern.compile("When this (Positive |Negative )?Status is active:");
    private static final String UNDER_THE_LINE_BEFORE = "[DoubleArrow]";

    /** "AI may not be able to play with this trait properly": about the computer, and not what the trait does. */
    private static final String ABOUT_THE_COMPUTER = "%CustomFactionAIReactivity";

    /** Such as LampOilStock. Atelier has to write it into a line of its own where the game has no word for a number. */
    private static final Pattern NAME_FROM_INSIDE_THE_GAME = Pattern.compile("\\b\\p{Lu}[\\p{Ll}\\d]+\\p{Lu}");
    private static final String WRITTEN_BY_ATELIER = "propertyEffect";
    private static final Pattern ONE_NUMBER = Pattern.compile("\\d+(\\.\\d+)?( per [^+]+)?");
    private static final String WRITTEN_BY_HAND = "mapperLine";
    private static final Pattern MORE_COST = Pattern.compile("\\+[\\d.]+%? (.*\\bCost)");
    private static final Pattern NOTHING = Pattern.compile("[+-]0%? ");
    /** "+1 Movement Points on Outside of battle". In its own lines the game says "Movement Points outside battle". */
    private static final Pattern OUTSIDE_BATTLE = Pattern.compile("( on| if)? Outside of battle\\b");
    /** "+2 Influence on Districts at least level 2". */
    private static final Pattern AT_LEAST_LEVEL = Pattern.compile("\\bat least level (\\d+)");
    /** "×(1 + (the larger of 0 and Chosen above the cap)) Dust Upkeep on Chosen": each of them adds the whole Upkeep once more. */
    private static final Pattern ONCE_MORE_FOR_EACH = Pattern.compile("^×\\(1 \\+ \\(the larger of 0 and ([^()]+)\\)\\) (.+)");

    /** "+(1 ÷ 3) Any Population granted as a reward will be converted to Corpses at this rate." The game's sentence expects the rate beside it. */
    private static final Pattern AT_THIS_RATE = Pattern.compile("^\\+\\(([^()]+)\\) (.+ at this rate)\\.$");

    private record Tooltip(String path, String target) {}

    private record Applied(String path, String place, @Nullable String target) {}

    private record AtAnEvent(String trait, String kind, String amount) {
        /** "+4 Influence per Era". A sum stands behind its word, "Influence, 4 + 2 per Era". */
        Amount gain() {
            String[] parts = amount.split(" ", 2);
            if (!ONE_NUMBER.matcher(amount).matches()) {
                return new Amount(Optional.of(kind), amount, true);
            }
            return new Amount(Optional.empty(), "+" + parts[0] + " " + kind + (parts.length > 1 ? " " + parts[1] : ""), true);
        }
    }

    private record Seat(String trait, String mark, @Nullable String rest) {}

    /**
     * @param step      of a population or a gauge; null for what is given at once
     * @param threshold what has to be reached for the step: a number, or a rule in words
     * @param rule      the record with the same rule; null for a number that is always the same
     * @param effect    the export's name for what kind of gift it is
     * @param target    what is given, or the record that says what it does
     */
    record Given(String path, @Nullable Integer step, @Nullable String threshold, @Nullable String rule, String effect, @Nullable String text,
                 @Nullable String target) {

        Given saying(String text) {
            return new Given(path, step, threshold, rule, effect, text, target);
        }
    }

    /**
     * @param words  what Atelier writes instead of the text
     * @param really not in the file: the right amount, where the text has a wrong one or none
     */
    record Line(String kind, String key, String state, @Nullable String text, @Nullable String words, @Nullable String shownIn,
                @Nullable Amount really) {

        Line saying(String text, Amount really) {
            return new Line(kind, key, state, text, null, shownIn, really);
        }

        Line filledWith(String words) {
            boolean under = text != null && text.startsWith(UNDER_THE_LINE_BEFORE);
            return new Line(kind, key, state, text, under ? UNDER_THE_LINE_BEFORE + words : words, shownIn, null);
        }
    }

    private final Catalogue catalogue;
    private final RichText texts;
    private final YieldReader yields;
    private final Map<String, Line[]> lines;
    private final Map<String, Line[]> never = new HashMap<>();
    private final Map<String, Line[]> noSuchEffect = new HashMap<>();
    private final Map<String, String> tooltips;
    private final Map<String, List<Applied>> applied;
    private final Map<String, List<Applied>> appliedByTraits;
    private final Map<String, List<Applied>> behindTraits;
    private final Map<String, List<Given>> given;
    private final CoralIncome coral;

    EffectReader(Export export, Catalogue catalogue, RichText texts, YieldReader yields) {
        export.needs("gives", "battleEffects");
        this.catalogue = catalogue;
        this.texts = texts;
        this.yields = yields;
        lines = export.field("tooltipLines", Line[].class);
        export.bad().reportIfNone("amount for each level of a District that is not known", lines.values().stream().flatMap(Stream::of)
                .flatMap(line -> Stream.ofNullable(line.words)).filter(words -> UnknownForEachLevel.formulaOf(words).isPresent()));
        tooltips = export.sql(TOOLTIPS).query(Tooltip.class).toMap(Tooltip::path, Tooltip::target);
        correctTheTooltips(export);
        sayWhatIsTakenOffACost();
        export.sql(GIVEN_AT_AN_EVENT).query(AtAnEvent.class).stream().forEach(this::sayTheAmount);
        new TraitLineReader(export, texts).wholeAmounts().forEach(this::sayTheWholeAmounts);
        applied = Stream.of(APPLIED, IN_BATTLE).flatMap(sql -> export.sql(sql).query(Applied.class).list().stream())
                .collect(groupingBy(Applied::path));
        setApartWhatNeverHappens(new NeverInBattle(export));
        new MissingStatuses(export).namedBy(ability -> lines.getOrDefault(tooltips.get(ability), new Line[0])).forEach(this::setApartWhatNothingDoes);
        Charges.in(export).forEach(charge -> sayWhatItDoes(charge, export.bad()));
        appliedByTraits = export.sql(APPLIED_BY_TRAITS).query(Applied.class).stream().collect(groupingBy(Applied::path));
        export.bad().reportIfNone("gift that the game hides", export.sql(HIDDEN_GIFTS).query(String.class).stream());
        given = export.sql(GIVEN).query(Given.class).stream().collect(groupingBy(Given::path));
        export.sql(OPENS_A_SEAT).query(Seat.class).stream().filter(seat -> seat.rest != null).forEach(this::sayWhenItOpens);
        coral = new CoralIncome(export, texts);
        applied.forEach((path, behind) -> correctByItsEffects(path, behind, (_, _) -> false));
        behindTraits = export.sql(BEHIND_A_TRAIT).query(Applied.class).stream().collect(groupingBy(Applied::path));
        // Only for traits: in a battle "per attack received" is right, and its effect says "per Hit Count".
        behindTraits.forEach((path, behind) -> correctByItsEffects(path, behind, this::countsTheWrongThings));
    }

    /** The amounts stand on the ability. A hero skill has the tooltip of the ability it gives. */
    private void correctTheTooltips(Export export) {
        Map<String, TooltipAmounts> amounts = export.field("tooltipAmounts", TooltipAmounts.class);
        export.bad().reportIfNone("words for a hole in a tooltip, with whom they reach", amounts.values().stream()
                .flatMap(one -> Stream.ofNullable(one.holes()).flatMap(List::stream)).filter(hole -> hole.canBeSaid() && hole.to() != null));
        var nouns = new AmountNouns(export);
        amounts.forEach((ability, found) -> Optional.ofNullable(tooltips.get(ability)).filter(lines::containsKey).ifPresent(tooltip ->
                export.bad().leaveOutIfBad(ability, "tooltipAmounts", () -> nouns.name(ability, found.correct(lines.get(tooltip))))
                        .ifPresent(right -> lines.put(tooltip, right))));
    }

    /** "+0.5 Population Buyout Cost" is a discount: the price is "1.5 - Population Buyout Cost". */
    private void sayWhatIsTakenOffACost() {
        List<String> differences = lines.values().stream().flatMap(Stream::of).map(Line::text)
                .filter(text -> text != null && text.contains(" - ")).toList();
        lines.replaceAll((_, tooltip) -> Stream.of(tooltip).map(line -> Optional.ofNullable(line.text)
                .map(MORE_COST::matcher).filter(Matcher::matches)
                .filter(cost -> differences.stream().anyMatch(text -> text.contains(" - " + cost.group(1) + ")")))
                .map(_ -> line.saying(line.text, new Amount(Optional.empty(), "-" + split(line.text).getFirst().words().substring(1))))
                .orElse(line)).toArray(Line[]::new));
    }

    /**
     * Where every effect behind a line has another amount than the line, the line is wrong. Then all effects that no line names belong to it.
     * Atelier compares only the tooltips of abilities, so the site does the same for a status and a trait.
     *
     * @param isWrongToo asks about a line, and all effects that no line names
     */
    private void correctByItsEffects(String path, List<Applied> behind, BiPredicate<Line, List<String>> isWrongToo) {
        lines.computeIfPresent(tooltips.getOrDefault(path, ""), (_, tooltip) -> {
            List<String> effects = behind.stream().flatMap(effect -> shownBy(effect.target).stream()).map(EffectLine::words).distinct().toList();
            List<String> said = Stream.of(tooltip).filter(EffectReader::isShown).flatMap(line -> split(line.text).stream()).map(EffectLine::words).toList();
            List<String> notSaid = effects.stream().filter(effect -> !isSaid(effect, said)).toList();
            return Stream.of(tooltip).map(line -> isWrong(line, effects) || isWrongToo.test(line, notSaid)
                    ? line.saying(line.text, new Amount(Optional.empty(), String.join(", ", notSaid))) : line).toArray(Line[]::new);
        });
    }

    private static boolean canBeWrong(Line line) {
        return line.kind.equals(WRITTEN_BY_HAND) && isShown(line) && line.words == null && line.really == null;
    }

    /** "+50 Science per Empires known", and the effect counts Declarations. */
    private boolean countsTheWrongThings(Line line, List<String> notSaid) {
        return canBeWrong(line) && notSaid.size() == 1 && split(line.text).stream().flatMap(own -> StatedAmount.in(own.words()).stream())
                .anyMatch(own -> StatedAmount.in(notSaid.getFirst()).filter(own::countsOtherThingsThan).isPresent());
    }

    private boolean isWrong(Line line, List<String> effects) {
        if (!canBeWrong(line)) {
            return false;
        }
        return split(line.text).stream().flatMap(own -> StatedAmount.in(own.words()).stream()).anyMatch(own -> {
            List<StatedAmount> aboutIt = effects.stream().flatMap(effect -> StatedAmount.in(effect).stream()).filter(own::isAbout).toList();
            return !aboutIt.isEmpty() && aboutIt.stream().noneMatch(own::isTheSameAs);
        });
    }

    private static boolean isSaid(String effect, List<String> tooltip) {
        return StatedAmount.in(effect).filter(does -> tooltip.stream().flatMap(line -> StatedAmount.in(line).stream()).anyMatch(own -> own.isTheSameAs(does)))
                .isPresent();
    }

    /** Its tooltip can also be about what the ability changes all the time. */
    private void setApartWhatNeverHappens(NeverInBattle rules) {
        rules.abilities().stream().filter(ability -> lines.containsKey(tooltips.get(ability))).forEach(ability -> {
            Line[] all = lines.get(tooltips.get(ability));
            Line[] real = rules.isAllOf(ability) && !applied.containsKey(ability) ? new Line[0] : rules.leaveOut(ability, all);
            lines.put(tooltips.get(ability), real);
            never.put(tooltips.get(ability), Stream.of(all).filter(line -> !List.of(real).contains(line)).toArray(Line[]::new));
        });
    }

    /** A heading with nothing else under it goes with the line. */
    private void setApartWhatNothingDoes(String ability, Set<Line> promises) {
        String tooltip = tooltips.get(ability);
        List<Line> others = Stream.of(lines.get(tooltip)).filter(line -> !promises.contains(line)).toList();
        boolean isAll = others.stream().allMatch(line -> line.text != null && line.text.endsWith(":"));
        noSuchEffect.put(tooltip, isAll ? lines.get(tooltip) : promises.toArray(Line[]::new));
        lines.put(tooltip, isAll ? new Line[0] : others.toArray(Line[]::new));
    }

    /** Where the rule or the text is another one, the text stays as it is. */
    private void sayWhatItDoes(Charge charge, BadRecords bad) {
        String tooltip = tooltips.get(charge.byClass());
        Line[] all = lines.getOrDefault(tooltip, new Line[0]);
        Optional<Ref> status = catalogue.at(charge.status());
        OptionalInt found = charge.wrongLine(all);
        if (status.isEmpty() || found.isEmpty()) {
            bad.report("The charge of the class " + charge.byClass() + " or the text about it has changed.");
            return;
        }
        int place = found.getAsInt();
        Line wrong = all[place];
        Line[] right = all.clone();
        right[place] = wrong.filledWith("<a=%s>%s</a> removes the <a=Retaliation>Retaliation</a> of the target"
                .formatted(status.get().key(), status.get().name()));
        lines.put(tooltip, right);
        if (Charges.promisesCriticalChance(wrong)) {
            noSuchEffect.put(tooltip, new Line[] {wrong});
        }
    }

    /** "When winning a Battle:", and the game shows the line behind it with a hole. By the rules the amount is known. */
    private void sayTheAmount(AtAnEvent event) {
        Line[] tooltip = lines.getOrDefault(tooltips.get(event.trait), new Line[0]);
        if (tooltip.length == 2 && isShown(tooltip[0]) && !isShown(tooltip[1])) {
            lines.put(tooltips.get(event.trait),
                    new Line[] {tooltip[0].saying(tooltip[0].text, event.gain())});
        }
    }

    private void sayWhenItOpens(Seat seat) {
        given.computeIfPresent(seat.trait, (_, gifts) -> gifts.stream()
                .map(gift -> seat.mark.equals(gift.target) ? gift.saying("It opens once " + seat.rest + ".") : gift).toList());
    }

    private void sayTheWholeAmounts(String tooltip, Map<Integer, String> amounts) {
        lines.computeIfPresent(tooltip, (_, said) -> {
            Line[] right = said.clone();
            amounts.forEach((number, amount) -> {
                if (number < said.length) { // else the tooltip itself is damaged, and that is reported
                    right[number] = said[number].saying(said[number].text, new Amount(Optional.empty(), amount));
                }
            });
            return right;
        });
    }

    /** @return nothing for a hero: the lines there are the numbers that a sum starts from, not what the hero has or does */
    List<EffectLine> of(String path, Kind kind) {
        if (kind == Kind.HERO) {
            return List.of();
        }
        List<EffectLine> found = firstLines(path, kind == Kind.POPULATION ? WHAT_A_POPULATION_EATS : Set.of());
        if (found.isEmpty() && kind == Kind.TRAIT && !appliedByTraits.containsKey(path)) {
            // No faction names "Communal Habitations", for every empire gets that trait. It says in plain words what the District does.
            return EffectLine.withoutRepeats(behindTraits.getOrDefault(path, List.of()).stream().flatMap(effect -> shownBy(effect.target).stream()).toList());
        }
        if (kind != Kind.TREATY) {
            return found;
        }
        return coral.of(path).map(income -> linesOf(path, income)).orElseGet(() -> found.stream().filter(line -> !namesATreaty(line)).toList());
    }

    /** A treaty about Coral, with the words of its tooltip behind the right ones. */
    private List<EffectLine> linesOf(String treaty, Amount income) {
        List<EffectLine> tooltip = EffectLine.withoutRepeats(given(treaty).stream().flatMap(gift -> shownBy(gift.target).stream()).toList());
        Stream<EffectLine> raises = coral.raisesOf(treaty).stream().flatMap(raise -> catalogue.at(raise.giver()).stream()
                .flatMap(giver -> split("+%d%% for the one who has the %s <a=%s>%s</a>"
                        .formatted(raise.percent(), giver.kind(), giver.key(), giver.name())).stream()));
        return Stream.concat(tooltip.stream().limit(1).map(line -> line.really(income)), raises).toList();
    }

    /** The lines of this treaty do not say what it gives, or how much. */
    boolean isUnclear(String treaty) {
        List<EffectLine> found = coral.of(treaty).isPresent() ? List.of() : firstLines(treaty, Set.of());
        return !found.isEmpty() && found.stream().allMatch(this::namesATreaty);
    }

    /**
     * Instead of what one gives: "+2 Share Coral Exploitation". Shared Research has "Deeper Collaboration Cost Modifier" and the other way round,
     * so such a line can even be wrong.
     */
    private boolean namesATreaty(EffectLine line) {
        return catalogue.listed(Kind.TREATY).stream().anyMatch(treaty -> line.words().contains(treaty.ref().name()));
    }

    private List<EffectLine> firstLines(String path, Set<String> hidden) {
        return Stream.of(linesAt(tooltips.get(path), hidden), linesAt(path, hidden), linesOfItsEffects(path, hidden))
                .filter(found -> !found.isEmpty()).findFirst().map(EffectReader::withoutItIsActive).orElse(List.of());
    }

    private static List<EffectLine> withoutItIsActive(List<EffectLine> lines) {
        var others = new ArrayList<EffectLine>();
        boolean isUnderIt = false;
        for (EffectLine line : lines) {
            if (WHILE_IT_IS_ACTIVE.matcher(line.words()).matches()) {
                isUnderIt = true;
            } else {
                isUnderIt = isUnderIt && !line.endsWithColon();
                others.add(isUnderIt ? line.notUnder() : line);
            }
        }
        return others;
    }

    /** The lines of a tooltip that never happen by the rules of the game, and those that promise what the thing has no effect for. */
    List<EffectLine> never(String path) {
        String tooltip = tooltips.get(path);
        return Stream.concat(linesOf(never.getOrDefault(tooltip, new Line[0]), (_, _) -> true).stream(),
                linesOf(noSuchEffect.getOrDefault(tooltip, new Line[0]), (_, _) -> true).stream().map(EffectLine::ofNoEffect)).toList();
    }

    /** The records behind the effects of a thing, by the places where it names them. A page can show what its neighbours add by itself. */
    List<String> applied(String path, String... places) {
        return applied.getOrDefault(path, List.of()).stream().filter(one -> List.of(places).contains(one.place)).map(Applied::target).toList();
    }

    /** The same of every sort, with all that it gives. */
    Stream<String> behind(String path) {
        return Stream.of(applied.getOrDefault(path, List.of()).stream().map(Applied::target),
                behindTraits.getOrDefault(path, List.of()).stream().map(Applied::target),
                given(path).stream().flatMap(gift -> Stream.ofNullable(gift.target))).flatMap(all -> all).distinct();
    }

    /** The words for one change of an effect; empty when the site does not show them. */
    Optional<String> wordsFor(String effect, int place) {
        Line[] all = lines.getOrDefault(effect, new Line[0]);
        return place < all.length && isShown(all[place]) ? Optional.ofNullable(all[place].text) : Optional.empty();
    }

    /**
     * What an affinity or a trait applies, with a mark on what the game hides. It hides an effect mostly because the trait says the same in
     * other words, so this is only for what no line of the trait says. A hidden "+0 Dust" is left out: it waits for something that would
     * change it.
     */
    List<EffectLine> appliedByTrait(String path) {
        Set<String> shown = given(path).stream().map(Given::target).collect(toSet());
        return appliedByTrait(path, line -> line.state.equals("rendered"), shown);
    }

    /** The same for effects that the game has no words for, such as "City Cap at most 1". So it never shows them. */
    List<EffectLine> rulesOfTrait(String path) {
        return appliedByTrait(path, line -> !line.state.equals("rendered"), Set.of());
    }

    private List<EffectLine> appliedByTrait(String path, Predicate<Line> wanted, Set<String> shown) {
        var said = new HashSet<List<Piece>>();
        return appliedByTraits.getOrDefault(path, behindTraits.getOrDefault(path, List.of())).stream()
                .flatMap(effect -> linesAt(effect.target, (_, line) -> wanted.test(line)).stream()
                        .map(line -> shown.contains(effect.target) ? line : line.hiddenByTheGame()))
                .filter(line -> said.add(line.text()) && !(line.notInTooltip() && NOTHING.matcher(line.words()).lookingAt())).toList();
    }

    /** The lines of an effect that the game has words for. */
    List<EffectLine> shownBy(String effect) {
        return linesAt(effect, (_, line) -> line.state.equals("rendered"));
    }

    List<EffectLine> linesOf(Collection<String> effects) {
        return EffectLine.withoutRepeats(effects.stream().flatMap(effect -> linesAt(effect, Set.of()).stream()).toList());
    }

    /** The sentences of the game about what a trait gives. They say what no line for an effect says, such as that Food cannot be used. */
    List<EffectLine> saidOfTrait(String path) {
        return EffectLine.withoutRepeats(given(path).stream().flatMap(gift -> split(gift.text).stream()).toList());
    }

    /**
     * Some of the lines of an effect. The file has one for each change that the effect makes, in the same order.
     *
     * @param wanted the place of the change, from 0
     */
    List<EffectLine> linesOf(String effect, IntPredicate wanted) {
        return linesAt(effect, (place, _) -> wanted.test(place));
    }

    /** Everything that a thing gives, in the order of the game. */
    List<Given> given(String path) {
        return given.getOrDefault(path, List.of());
    }

    List<EffectLine> linesOf(Given gift) {
        return linesOf(gift, Set.of());
    }

    private List<EffectLine> linesOf(Given gift, Set<String> hidden) {
        return gift.text == null ? linesAt(gift.target, hidden) : split(gift.text);
    }

    /** A step is left out: it needs its threshold beside it. */
    private List<EffectLine> linesOfItsEffects(String path, Set<String> hidden) {
        Stream<EffectLine> fromApplied = applied.getOrDefault(path, List.of()).stream()
                .flatMap(effect -> linesAt(effect.target, hidden).stream());
        Stream<EffectLine> fromGiven = given(path).stream().filter(gift -> gift.step == null).flatMap(gift -> linesOf(gift, hidden).stream());
        return EffectLine.withoutRepeats(Stream.concat(fromApplied, fromGiven).toList());
    }

    private List<EffectLine> linesAt(@Nullable String path, Set<String> hidden) {
        return linesAt(path, (_, line) -> !hidden.contains(line.key));
    }

    /** @param wanted takes the place of a line, too */
    private List<EffectLine> linesAt(@Nullable String path, BiPredicate<Integer, Line> wanted) {
        return linesOf(lines.getOrDefault(path, new Line[0]), wanted);
    }

    private List<EffectLine> linesOf(Line[] all, BiPredicate<Integer, Line> wanted) {
        var shown = new ArrayList<EffectLine>();
        for (int place = 0; place < all.length; place++) {
            Line line = all[place];
            if (isShown(line) && wanted.test(place, line)) {
                List<EffectLine> written = line.really != null
                        ? effectLine(line.text, Optional.of(line.really)).stream().toList()
                        : split(line.words != null ? line.words : line.text);
                if (!line.kind.equals(WRITTEN_BY_ATELIER) || written.stream().noneMatch(EffectReader::hasNameFromInsideTheGame)) {
                    shown.addAll(written);
                }
            }
        }
        return withoutLooseEnds(shown);
    }

    /** Where a line was left out, no heading may stay without its lines, and no line may stay under a heading that is gone. */
    private static List<EffectLine> withoutLooseEnds(List<EffectLine> shown) {
        List<EffectLine> lines = new ArrayList<>(EffectLine.withoutHeadingAtTheEnd(shown));
        for (int index = 0; index < lines.size() && lines.get(index).under(); index++) {
            lines.set(index, lines.get(index).notUnder());
        }
        return lines;
    }

    /** A line of game setup can differ from what happens in play. The condition of a synergy stands in its effect as well. */
    private static boolean isShown(Line line) {
        boolean ready = line.words != null || line.state.equals("rendered") || line.state.equals("rule");
        String rule = Optional.ofNullable(line.words).orElse(line.text);
        boolean saysNothing = line.state.equals("rule") && rule != null
                && (ONE_NUMBER_AGAINST_ANOTHER.matcher(rule).find() || rule.startsWith(A_WHOLE_SUM) || WHAT_IS_EATEN.matcher(rule).find());
        return ready && !saysNothing && line.shownIn == null && !line.kind.equals("synergyCondition") && !WHO_LEADS_AN_ARMY.contains(line.key)
                && !line.key.equals(ABOUT_THE_COMPUTER);
    }

    private static boolean hasNameFromInsideTheGame(EffectLine line) {
        return line.text().stream().flatMap(piece -> piece.text().stream()).anyMatch(NAME_FROM_INSIDE_THE_GAME.asPredicate());
    }

    private List<EffectLine> split(@Nullable String text) {
        return text == null ? List.of() : text.lines()
                .flatMap(line -> effectLine(line, Optional.empty()).stream()).toList();
    }

    private Optional<EffectLine> effectLine(String text, Optional<Amount> really) {
        String words = AT_LEAST_LEVEL.matcher(OUTSIDE_BATTLE.matcher(text).replaceAll(" outside battle")).replaceAll("of level $1 or higher");
        words = ONCE_MORE_FOR_EACH.matcher(words).replaceFirst("+100% $2 for each $1");
        words = UnknownForEachLevel.asSentence(words);
        // The rate stays on one line.
        words = AT_THIS_RATE.matcher(words)
                .replaceFirst(rate -> Matcher.quoteReplacement(rate.group(2) + ": " + rate.group(1).replace(' ', '\u00a0')));
        return texts.read(words).map(pieces ->
                new EffectLine(pieces, text.startsWith(UNDER_THE_LINE_BEFORE), really).withChange(yields.change(pieces))
                        .withFormula(UnknownForEachLevel.formulaOf(text)));
    }
}
