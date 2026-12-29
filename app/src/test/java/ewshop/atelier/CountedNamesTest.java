package ewshop.atelier;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CountedNamesTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Have 4 Pacified Village in your Empire           | Pacified Village                  | Have 4 Pacified Villages in your Empire
            Collect 3 Stash Curiosity                        | Stash Curiosity                   | Collect 3 Stash Curiosities
            Have at least 2 District - Level 2 in Empire     | District                          | Have at least 2 Districts - Level 2 in Empire
            Have at least 2 Veterancy Level in 2 of your Unit| Unit                              | Have at least 2 Veterancy Level in 2 of your Units
            Have 2 Improvement with Food-related Improvement | Food-related Improvement          | Have 2 Food-related Improvements
            Have 1 Improvement with Food-related Improvement | Food-related Improvement          | Have 1 Food-related Improvement
            Have 13 Number of researched Technologies        | Number of researched Technologies | Have 13 researched Technologies
            Build 1 Reed House                               | Reed House                        | Build 1 Reed House
            Have at least 11 Hero Level                      | Hero Level                        | Have at least 11 Hero Level
            Have 5 Called Population                         | Called Population                 | Have 5 Called Population
            Have 7 Units                                     | Unit                              | Have 7 Units
            """)
    void aNameBehindANumber(String sentence, String name, String words) {
        assertThat(CountedNames.in(sentence, List.of(name))).isEqualTo(words);
    }
}
