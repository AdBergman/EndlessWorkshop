package ewshop.domain.model.enums;

public enum MajorFaction {

    ASPECTS("Aspects"),
    KIN("Kin"),
    LORDS("Lords"),
    NECROPHAGES("Necrophages"),
    TAHUK("Tahuk"),
    TORMENTED("Tormented");

    private final String displayName;

    MajorFaction(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
