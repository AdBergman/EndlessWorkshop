import { usePlaceOfAddress } from "@/app/place";
import { useAddress } from "@/app/useAddress";
import { Answer } from "@/game/Answer";
import type { CitiesAnswer } from "@/game/cityTypes";
import { useAnswer } from "@/game/load";
import type { Approval } from "@/game/types";
import { Notes, Proof } from "@/parts/HowItWorks";
import { PageParts } from "@/parts/PageParts";
import { TitleLine } from "@/parts/TitleLine";
import { Choice } from "@/parts/Toolbar";
import { tabsLabel } from "../CityFilters";
import type { CityListProps } from "../lists";
import styles from "./Approval.module.css";
import { CityCap } from "./CityCap";
import { Levels } from "./Levels";
import { Lowers } from "./Lowers";
import { Raises } from "./Raises";

type HowApprovalWorksProps = Omit<CityListProps, "empty">;

const parts = [
  { id: "lowers", title: "What lowers it" },
  { id: "raises", title: "What raises it" },
  { id: "too-many-cities", title: "City Cap" },
];

/** "Why is my City at this level, what does it do, and what raises it?" */
export function HowApprovalWorks({ tabs, ...props }: HowApprovalWorksProps) {
  const { adjust } = useAddress();
  return (
    <>
      <TitleLine title="How Approval works" tabs={{ label: tabsLabel, tabs }}>
        <Choice
          label="Faction"
          all="For every faction"
          options={props.factions.map(({ key, name }) => ({ value: key, name: `For the ${name}` }))}
          value={props.player.faction?.key ?? ""}
          onChange={(key) => adjust({ faction: key || null })}
        />
        <PageParts parts={parts} className={styles.parts} />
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
  const { approval, answer, player } = props;
  usePlaceOfAddress(true);
  return (
    <div className={styles.page}>
      <Levels approval={approval} />
      <Lowers approval={approval} answer={answer} faction={player.faction} />
      <Raises {...props} />
      <CityCap cap={approval.cityCap} faction={player.faction} />
      <Notes>
        <Proof />
      </Notes>
    </div>
  );
}
