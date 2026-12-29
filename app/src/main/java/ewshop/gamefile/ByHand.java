package ewshop.gamefile;

import ewshop.domain.Ref;
import ewshop.domain.codex.AsTheGameHasIt;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * All that this site says otherwise than the game's texts, decided by a person and not found in the export. Keep it short: what is wrong in the
 * export itself is put right there. A test with the real file fails as soon as one of these does not fit it any more; then take it out.
 */
final class ByHand {
    /**
     * A thing that some texts call by a name it had once.
     *
     * @param inTexts what they say. The title of the thing stands there instead
     * @param inFull  what the page of the thing says that the game also calls it
     * @param keys    of the thing, and of what is only another record of it. The first one has the title
     */
    record OtherName(String inTexts, String inFull, List<String> keys) {}

    /**
     * An explanation that the rest of the data contradicts.
     *
     * @param says    a few words of it that are not true. Without them the game has a new text, and that one stands
     * @param instead with the game's own marks, so that its words are links
     */
    record OutOfDate(String says, String instead) {}

    static final List<OtherName> OTHER_NAMES = List.of(
            new OtherName("Forced March", "Forced March",
                    List.of("KinOfSheredyn_Military01", "FactionActionTypeKinOfSheredyn_Military01", "UnitedEmpire_Military01")),
            new OtherName("Joint Military", "Joint Military Treaty", List.of("Treaty_JointMilitary")),
            new OtherName("Share Coral Symbiosis", "Share Coral Symbiosis", List.of("Treaty_ShareCoralExploitation", "GameShareCoralExploitation")));

    /** The Order of Zelevas has them too, and no Era brings them. */
    static final Map<String, OutOfDate> OUT_OF_DATE = Map.of("GameHolyCommandment", new OutOfDate("only available to the Kin", """
            Special actions of the <a=Faction_KinOfSheredyn>Kin of Sheredyn</a> and the <a=Faction_UnitedEmpire>Order of Zelevas</a>. \
            The Kin unlock them with <a=CityWindow_Fortification>Fortification</a> in their <a=GameCapital>Capital</a>, \
            the Order with <a=GameTerritory>Territories</a>. Each has a cooldown; most cost <a=GameInfluence>Influence</a>."""));

    /** The export marks a tale as one, but not of these: all that they say about themselves is one, and their lines say what they do. */
    static final Set<String> ONLY_A_TALE = Set.of("FactionTrait_KinOfSheredyn_ChosenCap_FactionQuest", "HeroStatus_SarcophagusCarrier",
            "Status_HeroUnit_NecrophageFactionQuest", "Status_Unit_ReligiousRioter");

    /** They begin with a tale, and the paragraph behind it says what they do. Their lines say the same again; those of the Order are the Kin's. */
    static final Set<String> A_TALE_FIRST = Set.of("FactionTrait_AlternateNecrophage_Units", "FactionTrait_Aspects_Units",
            "FactionTrait_KinOfSheredyn_Units", "FactionTrait_LastLord_Units", "FactionTrait_Mukag_Units", "FactionTrait_Necrophage_Units",
            "FactionTrait_SandShaper_Units", "FactionTrait_UnitedEmpire_Units");

    private ByHand() {}

    /** Every text of the game with the titles of today. */
    static String withTitles(String text, Map<String, Ref> things) {
        String today = text;
        for (OtherName one : OTHER_NAMES) {
            Ref thing = things.get(one.keys.getFirst());
            today = thing == null ? today : today.replace(one.inTexts, thing.name());
        }
        return today;
    }

    /**
     * What the game says about a thing, sorted.
     *
     * @param rule      what is left without the tale, and true
     * @param tale      empty where the export has none and nothing here says that it is one
     * @param outOfDate what stood there instead of the rule
     */
    record Said(Optional<String> rule, Optional<String> tale, Optional<String> outOfDate) {}

    static Said sorted(String key, @Nullable String description, @Nullable String lore) {
        Optional<String> said = Optional.ofNullable(description);
        Optional<String> tale = Optional.ofNullable(lore);
        Optional<OutOfDate> wrong = Optional.ofNullable(OUT_OF_DATE.get(key)).filter(one -> said.filter(text -> text.contains(one.says)).isPresent());
        if (wrong.isPresent()) {
            return new Said(wrong.map(OutOfDate::instead), tale, said);
        }
        if (ONLY_A_TALE.contains(key)) {
            return new Said(Optional.empty(), tale.or(() -> said), Optional.empty());
        }
        if (beginsWithATale(key, description)) {
            int end = description.indexOf('\n');
            return new Said(Optional.of(description.substring(end + 1)), tale.or(() -> Optional.of(description.substring(0, end))), Optional.empty());
        }
        return new Said(said, tale, Optional.empty());
    }

    static boolean beginsWithATale(String key, @Nullable String description) {
        return A_TALE_FIRST.contains(key) && description != null && description.contains("\n");
    }

    static AsTheGameHasIt inTheGame(Ref thing) {
        return new AsTheGameHasIt(OTHER_NAMES.stream().filter(one -> one.keys.contains(thing.key())).map(OtherName::inFull).findFirst(), Optional.empty());
    }
}
