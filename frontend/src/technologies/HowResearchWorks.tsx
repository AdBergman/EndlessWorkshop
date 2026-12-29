import { useAddress } from "@/app/useAddress";
import { Explained, Part } from "@/parts/HowItWorks";

const id = "research";

/** What is the same for all technologies, under the table. */
export const HowResearchWorks = () => (
  <Explained id={id} title="How research works">
    <Part title="Eras">
      <p>Each Era unlocks after a number of technologies. Your starting technologies count.</p>
    </Part>
    <Part title="Prices">
      <p>Base prices, at Normal speed. They rise with each technology you research.</p>
      <p>Choose a faction and enter your number of technologies in the filters. Each open Era then shows your next price.</p>
    </Part>
    <Part title="Plan for a running game">
      <p>
        A new plan begins with the number of technologies from the filters, or with as many as your Era under My faction requires. Your
        starting technologies count. You can change the number at the first Era of the plan.
      </p>
    </Part>
  </Explained>
);

/** Where it stands on the page that is open. */
export const useHowResearchWorks = () => useAddress().addressWith({ explain: id });
