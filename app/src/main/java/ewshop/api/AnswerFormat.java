package ewshop.api;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;
import ewshop.application.codex.EffectRow;
import ewshop.application.codex.Entry;
import ewshop.application.codex.KindRow;
import ewshop.application.search.Search;
import ewshop.domain.Ability;
import ewshop.domain.Active;
import ewshop.domain.Building;
import ewshop.domain.Cost;
import ewshop.domain.District.Neighbours;
import ewshop.domain.District.Rule;
import ewshop.domain.EffectLine;
import ewshop.domain.Hero;
import ewshop.domain.Item;
import ewshop.domain.Piece;
import ewshop.domain.Source;
import ewshop.domain.Yield;
import ewshop.domain.codex.Status;
import ewshop.domain.quest.Amount;
import ewshop.domain.quest.Answer;
import ewshop.domain.quest.Event;
import ewshop.domain.quest.Outcome;
import ewshop.domain.quest.Outcomes;
import ewshop.domain.quest.Page;
import ewshop.domain.quest.Place;
import ewshop.domain.quest.Quest;
import ewshop.domain.quest.QuestRow;
import ewshop.domain.quest.QuestStory.Step;
import ewshop.domain.quest.Task;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Optional;
import org.springframework.boot.jackson.autoconfigure.JsonMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.accept.ContentNegotiationStrategy;
import org.springframework.web.accept.HeaderContentNegotiationStrategy;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.servlet.config.annotation.ContentNegotiationConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** How an answer says "not known" and "none": a null is written, an empty Optional is left out. */
@Configuration
class AnswerFormat implements WebMvcConfigurer {

    /**
     * The game data is answered in JSON, whatever a visitor asks for: a library on our classpath can also write YAML, and a browser or a
     * cache may keep an answer for a year.
     */
    @Override
    public void configureContentNegotiation(ContentNegotiationConfigurer formats) {
        var asked = new HeaderContentNegotiationStrategy();
        formats.strategies(List.of(request -> isAboutTheGame(request) ? ContentNegotiationStrategy.MEDIA_TYPE_ALL_LIST : asked.resolveMediaTypes(request)));
    }

    private static boolean isAboutTheGame(NativeWebRequest request) {
        return request.getNativeRequest(HttpServletRequest.class).getRequestURI().startsWith("/api/game/");
    }

    @Bean
    JsonMapperBuilderCustomizer emptyOptionalsAreLeftOut() {
        return json -> json
                .withConfigOverride(Optional.class, optional -> optional.setInclude(JsonInclude.Value.construct(Include.NON_ABSENT, Include.ALWAYS)))
                .addMixIn(Piece.class, OnlyWhenTrue.class)
                .addMixIn(EffectLine.class, OnlyWhenTrue.class)
                .addMixIn(EffectLine.Amount.class, OnlyWhenTrue.class)
                .addMixIn(Hero.class, OnlyWhenTrue.class)
                .addMixIn(Ability.class, OnlyWhenTrue.class)
                .addMixIn(Active.class, OnlyWhenTrue.class)
                .addMixIn(Cost.class, OnlyWhenTrue.class)
                .addMixIn(Building.Line.class, OnlyWhenTrue.class)
                .addMixIn(Yield.class, OnlyWhenTrue.class)
                .addMixIn(Rule.class, OnlyWhenTrue.class)
                .addMixIn(Neighbours.class, OnlyWhenTrue.class)
                .addMixIn(Item.class, OnlyWhenTrue.class)
                .addMixIn(Source.class, OnlyWhenTrue.class)
                .addMixIn(Quest.class, OnlyWhenTrue.class)
                .addMixIn(QuestRow.class, OnlyWhenTrue.class)
                .addMixIn(Place.class, OnlyWhenTrue.class)
                .addMixIn(Step.class, OnlyWhenTrue.class)
                .addMixIn(Answer.class, OnlyWhenTrue.class)
                .addMixIn(Task.class, OnlyWhenTrue.class)
                .addMixIn(Amount.class, OnlyWhenTrue.class)
                .addMixIn(Amount.Table.class, OnlyWhenTrue.class)
                .addMixIn(Event.class, OnlyWhenTrue.class)
                .addMixIn(Event.Choice.class, OnlyWhenTrue.class)
                .addMixIn(Outcome.class, OnlyWhenTrue.class)
                .addMixIn(Outcome.OnlyIf.class, OnlyWhenTrue.class)
                .addMixIn(Page.InTheSameGame.class, OnlyWhenTrue.class)
                .addMixIn(Outcomes.class, WithoutUnsaid.class)
                .addMixIn(Search.Hit.class, OnlyWhenTrue.class)
                .addMixIn(Entry.class, OnlyWhenTrue.class)
                .addMixIn(Entry.Cause.class, OnlyWhenTrue.class)
                .addMixIn(Entry.Brought.class, OnlyWhenTrue.class)
                .addMixIn(Entry.Same.class, OnlyWhenTrue.class)
                .addMixIn(EffectRow.class, OnlyWhenTrue.class)
                .addMixIn(KindRow.class, OnlyWhenTrue.class)
                .addMixIn(Status.class, OnlyWhenTrue.class);
    }

    /** For what is seldom true. Texts are most of an answer, and few pieces are bold. */
    private interface WithoutUnsaid {
        @JsonIgnore List<Outcome> unsaid();
    }

    private interface OnlyWhenTrue {
        @JsonInclude(Include.NON_DEFAULT) boolean bold();
        @JsonInclude(Include.NON_DEFAULT) boolean byKey();
        @JsonInclude(Include.NON_DEFAULT) boolean italic();
        @JsonInclude(Include.NON_DEFAULT) boolean under();
        @JsonInclude(Include.NON_DEFAULT) boolean notInTooltip();
        @JsonInclude(Include.NON_DEFAULT) boolean noSuchEffect();
        @JsonInclude(Include.NON_DEFAULT) boolean leftOpen();
        @JsonInclude(Include.NON_DEFAULT) boolean ofClass();
        @JsonInclude(Include.NON_DEFAULT) boolean around();
        @JsonInclude(Include.NON_DEFAULT) boolean drawnWithPopulation();
        @JsonInclude(Include.NON_DEFAULT) boolean notConfirmed();
        @JsonInclude(Include.NON_DEFAULT) boolean perLevel();
        @JsonInclude(Include.NON_DEFAULT) boolean byGame();
        @JsonInclude(Include.NON_DEFAULT) boolean onePerEmpire();
        @JsonInclude(Include.NON_DEFAULT) boolean oneOfSeveral();
        @JsonInclude(Include.NON_DEFAULT) boolean customFaction();
        @JsonInclude(Include.NON_DEFAULT) boolean afterFailure();
        @JsonInclude(Include.NON_DEFAULT) boolean canBeSkipped();
        @JsonInclude(Include.NON_DEFAULT) boolean atOnce();
        @JsonInclude(Include.NON_DEFAULT) boolean decided();
        @JsonInclude(Include.NON_DEFAULT) boolean mostOften();
        @JsonInclude(Include.NON_DEFAULT) boolean last();
        @JsonInclude(Include.NON_DEFAULT) boolean slip();
        @JsonInclude(Include.NON_DEFAULT) boolean negative();
        @JsonInclude(Include.NON_DEFAULT) boolean endsEarlier();
        @JsonInclude(Include.NON_DEFAULT) boolean percent();
        @JsonInclude(Include.NON_DEFAULT) boolean lastHolds();
        @JsonInclude(Include.NON_DEFAULT) boolean oneOf();
        @JsonInclude(Include.NON_DEFAULT) boolean saysAll();
        @JsonInclude(Include.NON_DEFAULT) boolean forGood();
        @JsonInclude(Include.NON_DEFAULT) boolean mixed();
        @JsonInclude(Include.NON_DEFAULT) boolean atStart();
        @JsonInclude(Include.NON_DEFAULT) boolean not();
        @JsonInclude(Include.NON_DEFAULT) boolean once();
        @JsonInclude(Include.NON_DEFAULT) boolean lasting();
        @JsonInclude(Include.NON_DEFAULT) boolean costs();
        @JsonInclude(Include.NON_DEFAULT) boolean ruleOfBattle();
        @JsonInclude(Include.NON_DEFAULT) boolean notInTheStandardGame();
        @JsonInclude(Include.NON_DEFAULT) boolean notAlways();
        @JsonInclude(Include.NON_DEFAULT) boolean onlySpread();
        @JsonInclude(Include.NON_DEFAULT) boolean onlyADraft();
        @JsonInclude(Include.NON_DEFAULT) boolean saysNothingElse();
        @JsonInclude(Include.NON_DEFAULT) boolean other();
        @JsonInclude(Include.NON_DEFAULT) boolean inBattle();
        @JsonInclude(Include.NON_DEFAULT) boolean setByTheGame();
        @JsonInclude(Include.NON_DEFAULT) boolean fromMonsoons();
        @JsonInclude(Include.NON_DEFAULT) int more();
        @JsonInclude(Include.NON_DEFAULT) int moreLines();
    }
}
