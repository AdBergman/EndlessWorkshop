package ewshop.api;

import ewshop.application.codex.Codex;
import ewshop.domain.Technologies;
import ewshop.domain.Technologies.EraStart;
import java.util.List;

/** Everything the technologies page shows: the table and one opened technology. The fields are those of {@link Technologies}. */
record TechnologiesResponse(List<TechnologyResponse> technologies, List<EraStart> eras) {

    static TechnologiesResponse of(Technologies technologies, Codex codex) {
        return new TechnologiesResponse(technologies.technologies().stream().map(technology -> TechnologyResponse.of(technology, codex)).toList(),
                technologies.eras());
    }
}
