package ewshop.encyclopedia;

/** The sections of the site, in the order of its header, with the words that lead from a page of the encyclopedia into them. */
enum Section {
    FACTIONS("Factions", "/factions", "Open in Factions", "See when you can propose it"),
    UNITS("Units", "/units", "Open in Units", "Compare it with all %d units"),
    HEROES("Heroes", "/heroes", "Open in Heroes", "Compare all heroes, skills and equipment"),
    TECHNOLOGIES("Technologies", "/tech", "Open in Technologies", "See its Era and plan your research"),
    CITIES("Cities", "/cities", "Open in Cities", "See what else helps your City"),
    QUESTS("Quests", "/quests", "Open in Quests", "See every answer and what it brings"),
    /** Without a view the address is the old Codex, until that goes. */
    CODEX("Codex", "/codex?view=contents", "Open in the Codex", "Search every word, ability and status");

    final String title;
    final String address;
    final String toOneThing;
    /** What a visitor gets there. It can name the number of all things of the kind. */
    final String reason;

    Section(String title, String address, String toOneThing, String reason) {
        this.title = title;
        this.address = address;
        this.toOneThing = toOneThing;
        this.reason = reason;
    }

    String toAll() {
        return this == CODEX ? "Open the Codex" : "Open " + title;
    }
}
