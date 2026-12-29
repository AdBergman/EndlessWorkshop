package ewshop.domain;

/**
 * A District, an improvement, a resource or its extractor as an old address names it. Not every one of them has a page today.
 *
 * @param firstLevel the key of its first level, which is its own unless it is a higher one
 */
public record OldBuilding(String key, boolean isDistrict, String name, String firstLevel) {}
