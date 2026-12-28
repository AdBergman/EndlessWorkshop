package ewshop.encyclopedia;

import static java.util.Comparator.comparing;
import static java.util.stream.Collectors.toMap;

import ewshop.core.Ability;
import ewshop.core.Ref;
import java.util.List;
import java.util.Map;

/** The abilities of a unit, a hero or a piece of equipment, each with what it does. Those of its class come last. */
record AbilityRows(Addresses addresses, GameWords words, Map<String, Ability> abilities) {

    static AbilityRows of(Addresses addresses, GameWords words, List<Ability> abilities) {
        return new AbilityRows(addresses, words, abilities.stream().collect(toMap(ability -> ability.ref().key(), ability -> ability, (one, _) -> one)));
    }

    /** @param who has them, in a sentence about its own Tile: "Unit" or "Hero" */
    Html part(String title, List<Ref> own, String who) {
        List<Ability> known = known(own);
        return Parts.part(title, known.size(), Parts.rows(known.stream().map(ability -> row(ability, who)).toList()));
    }

    private Html row(Ability ability, String who) {
        String how = ability.active().map(active -> EntryWords.use(active, who)).orElse(ability.ofClass() ? "Comes with its class" : "");
        return Parts.row(Html.link(addresses.of(ability.ref()), ability.ref().name()), how,
                words.whatItDoes(ability.ref(), ability.effects(), ability.never().orElse(List.of())));
    }

    /** Without what every one of its class has. */
    List<String> namesOfItsOwn(List<Ref> own) {
        return known(own).stream().filter(ability -> !ability.ofClass()).map(ability -> ability.ref().name()).distinct().toList();
    }

    private List<Ability> known(List<Ref> own) {
        return own.stream().map(ref -> abilities.get(ref.key())).filter(ability -> ability != null).sorted(comparing(Ability::ofClass)).toList();
    }
}
