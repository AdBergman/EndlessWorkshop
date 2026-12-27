import { Faction } from "@/types/dataTypes";
import { selectSelectedFaction, selectSetSelectedFaction, useFactionSelectionStore } from "@/stores/factionSelectionStore";
import { useTechPlannerStore } from "@/stores/techPlannerStore";
import "./FactionChoice.css";

const factions = [
    { isMajor: true, enumFaction: Faction.KIN, minorName: null, uiLabel: "Kin" },
    { isMajor: true, enumFaction: Faction.LORDS, minorName: null, uiLabel: "Lords" },
    { isMajor: true, enumFaction: Faction.TAHUK, minorName: null, uiLabel: "Tahuk" },
    { isMajor: true, enumFaction: Faction.ASPECTS, minorName: null, uiLabel: "Aspects" },
    { isMajor: true, enumFaction: Faction.NECROPHAGES, minorName: null, uiLabel: "Necrophages" },
];

/** The faction buttons of the old header. Only the old technology tree still needs them. */
export default function FactionChoice() {
    const selectedFaction = useFactionSelectionStore(selectSelectedFaction);
    const setSelectedFaction = useFactionSelectionStore(selectSetSelectedFaction);
    const clearSelectedTechs = useTechPlannerStore((state) => state.clearSelectedTechs);

    return (
        <div className="faction-selector" role="group" aria-label="Faction">
            {factions.map((faction) => (
                <button
                    key={faction.uiLabel}
                    className={
                        selectedFaction.isMajor && selectedFaction.enumFaction === faction.enumFaction ? "active" : ""
                    }
                    onClick={() => {
                        setSelectedFaction(faction);
                        clearSelectedTechs();
                    }}
                >
                    {faction.uiLabel}
                </button>
            ))}
        </div>
    );
}
