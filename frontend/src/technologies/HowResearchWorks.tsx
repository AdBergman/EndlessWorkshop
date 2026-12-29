import { useAddress } from "@/app/useAddress";
import { Explained, Part } from "@/parts/HowItWorks";

const id = "research";

/** What is the same for all technologies, under the table. */
export const HowResearchWorks = () => (
  <Explained id={id} title="How research works">
    <Part title="Eras">
      <p>An Era opens once you have so many technologies, your starting ones included.</p>
    </Part>
    <Part title="Prices">
      <p>List prices, at Normal speed, before discounts. They rise with each technology that you have.</p>
      <p>With a faction chosen, say in the filters how many technologies you have, and you see what your next one costs in each open Era.</p>
    </Part>
    <Part title="A plan in the middle of a game">
      <p>
        A new plan begins where you are: with as many technologies known as you have said in the filters, or as your Era under My faction needs.
        The number stands in its first line, your starting ones included, and you can change it there.
      </p>
    </Part>
  </Explained>
);

/** Where it stands on the page that is open. */
export const useHowResearchWorks = () => useAddress().addressWith({ explain: id });
