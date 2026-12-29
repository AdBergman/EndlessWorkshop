import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { erasToChoose } from "@/game/eras";
import { useAnswer } from "@/game/load";
import type { Approval } from "@/game/types";
import { Notes, Proof } from "@/parts/HowItWorks";
import { PageParts } from "@/parts/PageParts";
import { TitleLine } from "@/parts/TitleLine";
import { Choice } from "@/parts/Toolbar";
import { tabsOf } from "../CityFilters";
import type { CityListProps } from "../lists";
import styles from "./Approval.module.css";
import { CityCap } from "./CityCap";
import { Levels } from "./Levels";
import { Lowers } from "./Lowers";
import { Raises } from "./Raises";

type HowApprovalWorksProps = Omit<CityListProps, "empty">;

const eras = Array.from({ length: erasToChoose }, (_, index) => index + 1);

const parts = [
  { id: "lowers", title: "Losses" },
  { id: "raises", title: "Gains" },
  { id: "too-many-cities", title: "City Cap" },
];

/** "Why is my City at this level, what does it do, and what raises it?" */
export function HowApprovalWorks({ tabs, ...props }: HowApprovalWorksProps) {
  const { adjust } = useAddress();
  return (
    <>
      <TitleLine title="Approval" tabs={tabsOf(tabs)}>
        <div className={styles.choices}>
          <Choice
            label="Faction"
            all="All factions"
            options={props.factions.map(({ key, name }) => ({ value: key, name }))}
            value={props.player.faction?.key ?? ""}
            onChange={(key) => adjust({ faction: key || null })}
          />
          <Choice
            label="Era"
            all="Any Era"
            options={eras.map((era) => ({ value: `${era}`, name: `By Era ${era}` }))}
            value={`${props.filters.era ?? ""}`}
            onChange={(era) => adjust({ era: era || null })}
          />
        </div>
        <PageParts parts={parts} className={`${styles.parts} jumps`} />
      </TitleLine>
      <Answer of="rules of Approval">
        <Rules {...props} />
      </Answer>
    </>
  );
}

function Rules({ answer, ...props }: Omit<HowApprovalWorksProps, "tabs">) {
  const approval = useAnswer<Approval>("/approval");
  return approval && answer && <Tables {...props} approval={approval} answer={answer} />;
}

export interface ApprovalProps extends Omit<HowApprovalWorksProps, "tabs"> {
  approval: Approval;
  answer: CitiesAnswer;
}

function Tables(props: ApprovalProps) {
  const { approval, answer, factions, player } = props;
  usePlaceOfAddress(true);
  return (
    <div className={styles.page}>
      <Levels approval={approval} />
      <Lowers approval={approval} answer={answer} factions={factions} faction={player.faction} />
      <Raises {...props} />
      <CityCap cap={approval.cityCap} faction={player.faction} />
      <Notes>
        <Proof />
      </Notes>
    </div>
  );
}
