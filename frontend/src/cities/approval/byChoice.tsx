import { rowLine } from "@/game/buildings/linesOf";
import { ShortPrice } from "@/game/ShortPrice";
import { ThingLink } from "@/game/ThingLink";
import type { ApprovalAction, ApprovalFromTrait, ApprovalPrice } from "@/game/types";
import { anyOf, turns } from "@/game/words";
import { RowLines } from "../RowLines";
import { turnsOfGains } from "./words";
import columnStyles from "../columns.module.css";

const Price = ({ price: { amount, rises, currency }, className }: { price: ApprovalPrice; className?: string }) => (
  <ShortPrice costs={[{ currency, amount }]} before={rises ? "from " : ""} className={className} />
);

/** What an action gives. What stands in the column with the limits is left out. "Pious Stance: +5 Approval per Called Population, 5 turns": a line with a stance before it holds only there. */
export const GainsOfAction = ({ action }: { action: ApprovalAction }) => (
  <RowLines
    lines={action.gains.map(({ stances, later, turns: lasts, line }) => {
      const { content, rank } = rowLine(line, "approval");
      const where = stances.length > 0 && `${anyOf(stances)} Stance${later ? ", later" : ""}: `;
      return {
        rank,
        content: (
          <>
            {where && <span className="muted">{where}</span>}
            {content}
            {lasts !== undefined && lasts !== turnsOfGains(action) && `, ${turns(lasts)}`}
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
      {first.price ? <Price price={first.price} className={columnStyles.aligned} /> : "By a rule"}
      {different.length > 0 && (
        <div className="muted">{different.map(({ name, price }) => `${name}\u00a0${price!.amount.toLocaleString("en")}`).join(", ")}</div>
      )}
    </>
  );
}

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
