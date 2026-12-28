package ewshop.facade.impl;

import ewshop.domain.service.UnitImportService;
import ewshop.facade.dto.importing.ImportSummaryDto;
import ewshop.facade.dto.importing.units.UnitImportBatchDto;
import ewshop.facade.dto.importing.units.UnitImportUnitDto;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class UnitImportAdminFacadeImplTest {

    private final UnitImportAdminFacadeImpl facade =
            new UnitImportAdminFacadeImpl(new UnitImportService(null), null);

    @Test
    void importUnits_refusesToWriteWhenAllRowsAreFiltered() {
        UnitImportBatchDto file = new UnitImportBatchDto(
                "Endless Legend 2",
                "0.80",
                "0.1.0",
                "2026-06-06T00:00:00Z",
                "units",
                List.of(
                        unit("Unit_Kin_Hidden", "Kin", true, "UnitClass_Ranged", false),
                        unit("Unit_Kin_LandUnit", "Kin", true, "UnitClass_Prototype_LandUnit", true)
                )
        );

        assertThatThrownBy(() -> facade.importUnits(file))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Unit import produced 0 public units");
    }

    @Test
    void importUnits_reportsFailedRowsWithoutWritingWhenNoRowsMap() {
        UnitImportBatchDto file = new UnitImportBatchDto(
                "Endless Legend 2",
                "0.80",
                "0.1.0",
                "2026-06-06T00:00:00Z",
                "units",
                List.of(
                        unit(null, "FutureFaction", true, "UnitClass_Ranged", true)
                )
        );

        ImportSummaryDto summary = facade.importUnits(file);

        assertThat(summary.counts().received()).isEqualTo(1);
        assertThat(summary.counts().failed()).isEqualTo(1);
        assertThat(summary.counts().inserted()).isZero();
        assertThat(summary.diagnostics().errors()).hasSize(1);
    }

    @Test
    void rejectsMixedInvalidSnapshotBeforeCallingPersistence() {
        UnitImportBatchDto file = new UnitImportBatchDto("EL2", "1", "1", "now", "units", List.of(
                unit("Unit_SandShaper", "SandShaper", true, "UnitClass_Ranged", true),
                unit(null, "SandShaper", true, "UnitClass_Ranged", true)));
        assertThatThrownBy(() -> facade.importUnits(file)).isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("no data was written or deleted");
    }

    private static UnitImportUnitDto unit(
            String unitKey,
            String faction,
            boolean majorFaction,
            String unitClassKey,
            Boolean isPlayerFacing
    ) {
        return new UnitImportUnitDto(
                unitKey,
                unitKey,
                faction,
                majorFaction,
                false,
                false,
                "Land",
                null,
                List.of(),
                0,
                unitClassKey,
                null,
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                List.of(),
                false,
                isPlayerFacing,
                false,
                false,
                false,
                false
        );
    }
}
