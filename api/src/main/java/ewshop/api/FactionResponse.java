package ewshop.api;

/** One address answers with both kinds of factions. They share nothing but that, so a page asks for the kind that it is about. */
sealed interface FactionResponse permits MajorFactionResponse, MinorFactionResponse {}
