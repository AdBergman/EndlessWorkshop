package ewshop.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.jayway.jsonpath.JsonPath;
import ewshop.testing.AnswerFile;
import ewshop.testing.SiteTest;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SiteTest
class ApprovalControllerTest {
    @Autowired MockMvcTester site;

    @Test
    void whatTakesApprovalStandsBesideWhatItIsGoodFor() throws IOException {
        String json = site.get().uri("/api/game/approval").exchange().getResponse().getContentAsString();
        var answer = JsonPath.parse(json);

        assertThat(answer.read("$.start", Integer.class)).isEqualTo(35);
        assertThat(answer.<List<String>>read("$.steps[*].name")).containsExactly("Grumpy", "Yawning", "Humming");
        assertThat(answer.<List<Integer>>read("$.vocations[?(@.whenFull == true)].each[*].amount")).containsExactly(-7);
        assertThat(answer.<List<Integer>>read("$.cityCap.changes[?(@.era)].era")).containsExactly(2, 3);
        AnswerFile.isUpToDate("approval", "Approval", json);
    }
}
