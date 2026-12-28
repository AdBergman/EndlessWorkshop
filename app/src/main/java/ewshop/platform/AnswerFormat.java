package ewshop.platform;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;
import ewshop.core.Ability;
import ewshop.core.Active;
import ewshop.core.Building;
import ewshop.core.Cost;
import ewshop.core.District.Neighbours;
import ewshop.core.District.Rule;
import ewshop.core.EffectLine;
import ewshop.core.Hero;
import ewshop.core.Item;
import ewshop.core.Piece;
import ewshop.core.Source;
import ewshop.core.Yield;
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

/**
 * How an answer says "not known" and "none": a null is written, an empty Optional is left out. The old answers hold no Optional, so
 * nothing changes for them.
 */
@Configuration
class AnswerFormat implements WebMvcConfigurer {

    /**
     * The new addresses answer in JSON, whatever a visitor asks for: a library on our classpath can also write YAML, and a browser or a
     * cache may keep an answer for a year. The old addresses still look at what is asked for.
     */
    @Override
    public void configureContentNegotiation(ContentNegotiationConfigurer formats) {
        var asked = new HeaderContentNegotiationStrategy();
        formats.strategies(List.of(request -> isNew(request) ? ContentNegotiationStrategy.MEDIA_TYPE_ALL_LIST : asked.resolveMediaTypes(request)));
    }

    private static boolean isNew(NativeWebRequest request) {
        String address = request.getNativeRequest(HttpServletRequest.class).getRequestURI();
        return address.startsWith("/api/game/") || address.startsWith("/api/builds");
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
                .addMixIn(Source.class, OnlyWhenTrue.class);
    }

    /** For what is seldom true. Texts are most of an answer, and few pieces are bold. */
    private interface OnlyWhenTrue {
        @JsonInclude(Include.NON_DEFAULT) boolean bold();
        @JsonInclude(Include.NON_DEFAULT) boolean italic();
        @JsonInclude(Include.NON_DEFAULT) boolean under();
        @JsonInclude(Include.NON_DEFAULT) boolean notInTooltip();
        @JsonInclude(Include.NON_DEFAULT) boolean leftOpen();
        @JsonInclude(Include.NON_DEFAULT) boolean ofClass();
        @JsonInclude(Include.NON_DEFAULT) boolean around();
        @JsonInclude(Include.NON_DEFAULT) boolean drawnWithPopulation();
        @JsonInclude(Include.NON_DEFAULT) boolean notConfirmed();
        @JsonInclude(Include.NON_DEFAULT) boolean perLevel();
        @JsonInclude(Include.NON_DEFAULT) boolean byGame();
        @JsonInclude(Include.NON_DEFAULT) boolean onePerEmpire();
        @JsonInclude(Include.NON_DEFAULT) boolean oneOfSeveral();
    }
}
