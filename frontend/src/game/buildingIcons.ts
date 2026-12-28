import type { Ref } from "./types";

/* The pictures that the game has of its improvements and Districts, by their keys. */

/** So many have a file with their own name. The game writes its beginning in three ways. */
const byName = (beginning: string, family: string, ends: string) =>
  ends.split(" ").map((end) => [`${family}${end}`, `constructibles/${beginning}${family}${end}`]);

const files: Record<string, string> = {
  ...Object.fromEntries([
    ...byName(
      "UI_",
      "DistrictImprovement_",
      "Bridge_04 Bridge_05 City_Center_00 City_Center_08 Extractor_00 Extractor_08 Extractor_09 Food_00 Food_01 Food_03 Food_04 " +
        "Food_05 Food_07 Food_09 Food_10 Industry_01 Industry_03 Industry_04 Influence_02 Influence_04 Influence_05 Influence_06 " +
        "Influence_07 Influence_08 Influence_09 Military_00 Military_01 Military_03 Military_07 Military_09 Money_02 Money_03 " +
        "Money_04 Money_05 Money_07 Science_00 Science_02 Science_03 Science_04 Science_07 Science_10 TradingPost_00",
    ),
    ...byName("UI_Icon_", "DistrictImprovement_MinorFaction_", "00 01 02 03 04 05 06 07 08 09 10 11 12 13 14"),
    ...byName("UI_Icon_", "Aspect_DistrictImprovement_", "04"),
    ...byName("UI_icon_", "Aspect_DistrictImprovement_", "02"),
    ...byName("UI_icon_", "DistrictImprovement_Population_", "01"),
    ...byName("UI_icon_", "KinOfSheredyn_DistrictImprovement_", "01 03 04"),
    ...byName("UI_icon_", "LastLord_DistrictImprovement_", "00 01 02 03"),
    ...byName("UI_icon_", "Mukag_DistrictImprovement_", "00 01 06"),
    ...byName("UI_icon_", "Necrophage_DistrictImprovement_", "01 02 03 05 CityCenter_Level2 CityCenter_Level3 CityCenter_Level4"),
  ]),

  // The game gives these the picture of another name.
  Aspect_DistrictImprovement_00: "constructibles/UI_icon_Aspect_DistrictImprovement_03",
  Aspect_DistrictImprovement_01: "constructibles/UI_Icon_Aspect_DistrictImprovement_00",
  Aspect_DistrictImprovement_03: "constructibles/UI_icon_Aspect_DistrictImprovement_01",
  DistrictImprovement_City_Center_01: "constructibles/UI_DistrictImprovement_Science_01",
  DistrictImprovement_City_Center_02: "constructibles/UI_DistrictImprovement_Industry_08",
  DistrictImprovement_City_Center_03: "constructibles/UI_DistrictImprovement_Military_05",
  DistrictImprovement_City_Center_04: "constructibles/UI_DistrictImprovement_Science_06",
  DistrictImprovement_City_Center_05: "constructibles/UI_DistrictImprovement_Money_09",
  DistrictImprovement_Food_08: "constructibles/UI_icon_DistrictImprovement_Population_02",
  DistrictImprovement_Industry_07: "constructibles/UI_DistrictImprovement_Industry_09",
  DistrictImprovement_Industry_10: "constructibles/UI_DistrictImprovement_Industry_07",
  DistrictImprovement_Population_00: "constructibles/UI_DistrictImprovement_City_Center_04",
  DistrictImprovement_Population_02: "constructibles/UI_DistrictImprovement_City_Center_03",
  DistrictImprovement_Population_03: "constructibles/UI_icon_DistrictImprovement_Population_00",
  DistrictImprovement_TradingPost_03: "constructibles/UI_DistrictImprovement_Extractor_07",
  KinOfSheredyn_DistrictImprovement_00: "constructibles/UI_KinOfSheredyn_DistrictImprovement_Industry_00",
  KinOfSheredyn_DistrictImprovement_02: "constructibles/UI_icon_KinOfSheredyn_DistrictImprovement_05",
  KinOfSheredyn_DistrictImprovement_05: "constructibles/UI_icon_KinOfSheredyn_DistrictImprovement_00",
  Necrophage_DistrictImprovement_00: "constructibles/UI_Necrophage_DistrictImprovement_Food_00",
  Necrophage_DistrictImprovement_04: "constructibles/UI_icon_Necrophage_DistrictImprovement_CityCenter_Level2",
  Necrophage_District_Appendage00_Tier1_v2: "constructibles/UI_SpecialResources_Cadavers",

  // The version of one faction, for the building of the same name that it stands for.
  Aspect_DistrictImprovement_Money_07: "constructibles/UI_DistrictImprovement_Money_07",
  KinOfSheredyn_DistrictImprovement_Influence_05: "constructibles/UI_DistrictImprovement_Influence_05",
  LastLord_DistrictImprovement_City_Center_00: "constructibles/UI_DistrictImprovement_City_Center_00",
  SandShaper_DistrictImprovement_Food_09: "constructibles/UI_DistrictImprovement_Food_09",

  // Districts: what the game shows for them, most of all on its research screen.
  District_Tier0_Generic: "constructibles/UI_Common_Foundation",
  District_Tier1_Anomaly: "technologies/UI_Technology_UnlockCategory_District_Anomaly",
  District_Tier1_Bridge_Exploitation: "technologies/UI_Technology_UnlockCategory_Bridge",
  District_Tier1_Food: "technologies/UI_Technology_UnlockCategory_District_Food",
  District_Tier1_Industry: "technologies/UI_Technology_UnlockCategory_District_Industry",
  District_Tier1_Influence: "technologies/UI_Technology_UnlockCategory_District_Influence",
  District_Tier1_Military: "technologies/UI_Technology_UnlockCategory_District_Military",
  District_Tier1_Money: "technologies/UI_Technology_UnlockCategory_District_Dust",
  District_Tier1_Population: "technologies/UI_Technology_UnlockCategory_District_Population",
  District_Tier1_Science: "technologies/UI_Technology_UnlockCategory_District_Science",
  LastLord_District_LordsEstate00: "technologies/UI_Common_LastLord_LordsEstate",
  Sandshaper_District_Tier1_Industry: "technologies/UI_Technology_UnlockCategory_District_Industry",
};

/** Undefined for a building that the game has no picture of: its name stands alone then. */
export const buildingIcon = ({ key }: Pick<Ref, "key">): string | undefined => files[key] && `/svg/${files[key]}.svg`;

export const allBuildingIcons = Object.keys(files).map((key) => buildingIcon({ key })!);
