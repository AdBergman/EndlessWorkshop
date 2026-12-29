import { CurrencyIcon } from "@/game/CurrencyIcon";
import { rowLine } from "@/game/buildings/linesOf";
import { ThingLink } from "@/game/ThingLink";
import type { ApprovalAction, ApprovalFromTrait, ApprovalPrice } from "@/game/types";
import { anyOf, turns } from "@/game/words";
import { RowLines } from "../RowLines";
import styles from "./Approval.module.css";

/** "from 50 Dust". The icon stands for the name, which is only heard. */
const Price = ({ price: { amount, rises, currency } }: { price: ApprovalPrice }) => (
  <span className={styles.amount}>
    {rises && "from "}
    {amount.toLocaleString("en")}&nbsp;
    <CurrencyIcon of={currency} />
    <span className="heard">{currency.name}</span>
  </span>
);

/** What an action gives. "Pious Stance: +5 Approval per Called Population, 5 turns": a line with a stance before it holds only there. */
export const GainsOfAction = ({ gains }: { gains: ApprovalAction["gains"] }) => (
  <RowLines
    lines={gains.map(({ stances, later, turns: lasts, line }) => {
      const { content, rank } = rowLine(line, "approval");
      const where = stances.length > 0 && `${anyOf(stances)} Stance${later ? ", later" : ""}: `;
      return {
        rank,
        content: (
          <>
            {where && <span className="muted">{where}</span>}
            {content}
            {lasts !== undefined && `, ${turns(lasts)}`}
          </>
        ),
      };
    })}
  />
);

/** "from 100 Science", and under it what the price is in the other stances. */
export function PriceOfAction({ stances: [first, ...others] }: { stances: ApprovalAction["stances"] }) {
  const different = others.filter(({ price }) => price && price.amount !== first.price?.amount);
  return (
    <>
      {first.price ? <Price price={first.price} /> : "By a rule"}
      {different.length > 0 && (
        <div className="muted">{different.map(({ name, price }) => `${name}\u00a0${price!.amount.toLocaleString("en")}`).join(", ")}</div>
      )}
    </>
  );
}

/** "One City" and "at least 10 turns": it lasts longer at a higher level. */
export const limitsOfAction = ({ inOneCity, turns: lasts }: ApprovalAction): string[] =>
  [inOneCity && "One City", lasts !== undefined && `at least ${turns(lasts)}`].filter((limit) => limit !== false);

/** "Observatory from 50 Dust", and "Library 5 Glassteel in 2 turns" that it is made into. */
export const PricesOfStages = ({ stages }: Pick<NonNullable<ApprovalFromTrait["first"]>, "stages">) =>
  stages.length === 0 ? (
    "Not known"
  ) : (
    <div>
      {stages.map(({ thing, price, turns: takes }) => (
        <div key={thing.key}>
          <ThingLink thing={thing} /> <Price price={price} />
          {takes !== undefined && takes > 1 && ` in ${turns(takes)}`}
        </div>
      ))}
    </div>
  );
