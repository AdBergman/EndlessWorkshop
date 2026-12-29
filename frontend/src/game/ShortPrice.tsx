import { Fragment, use } from "react";
import { Hint } from "@/parts/Hint";
import { TitleIsUnseen } from "@/parts/titleIsUnseen";
import { CurrencyIcon } from "./CurrencyIcon";
import { iconOfThing, textIcon } from "./icons";
import { firstPrice, firstPriceInWords } from "./price";
import type { Cost } from "./types";
import { allOf } from "./words";
import styles from "./Costs.module.css";

type Amount = Pick<Cost, "currency" | "amount" | "grows" | "notConfirmed">;

interface ShortPriceProps {
  costs: Amount[];
  before?: string;
  after?: string;
  /** What is paid for, where it is not the thing of the row: "to upgrade a Legionary". It stands beside the name. */
  purpose?: string;
  /** Where a phone has no room for the names either. */
  neverNamed?: boolean;
  className?: string;
}

/**
 * The price of a table, the same on every page: "from 60 [sign]". Whoever rests on the sign or comes to it with the keyboard reads its
 * name, and it is always heard. A phone, which has no title over the price, says the name beside it. A price that is not confirmed is
 * left to the details.
 */
export function ShortPrice({ costs, before = "", after = "", purpose, neverNamed, className }: ShortPriceProps) {
  const isUnseen = use(TitleIsUnseen);
  const isNamed = isUnseen && !neverNamed;
  const sure = costs.filter((cost) => !cost.notConfirmed);
  if (sure.length === 0) return null;
  const price = (
    <span className={className} tabIndex={isNamed ? undefined : 0}>
      {sure.map((cost, index) => (
        <Fragment key={cost.currency.key}>
          {isNamed && index > 0 && " "}
          <OneAmount cost={cost} before={before} after={after} isNamed={isNamed} isLast={index === sure.length - 1} />
        </Fragment>
      ))}
    </span>
  );
  if (isNamed) return price;
  const words = `${before}${allOf(sure.map(firstPriceInWords))}${after}`;
  return <Hint content={purpose ? `${words} ${purpose}` : words}>{price}</Hint>;
}

interface OneAmountProps {
  cost: Amount;
  before: string;
  after: string;
  isNamed: boolean;
  isLast: boolean;
}

function OneAmount({ cost, before, after, isNamed, isLast }: OneAmountProps) {
  const { price, from } = firstPrice(cost);
  const { currency } = cost;
  const hasSign = textIcon(iconOfThing(currency) ?? "") !== undefined;
  return (
    <span className={`${styles.cost} ${styles.short} ${isNamed ? styles.named : ""}`}>
      {price !== undefined && `${before}${from}${price.toLocaleString("en")}\u00a0`}
      <CurrencyIcon of={currency} />
      <span className={isNamed || !hasSign ? styles.name : "heard"}>
        {currency.name}
        {!isLast && ", "}
      </span>
      {price === undefined && " by a rule"}
      {after}
    </span>
  );
}
