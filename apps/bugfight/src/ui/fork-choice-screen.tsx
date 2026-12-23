import type { WorkshopGreeting } from "../content/campaign.ts";
import type { ForkOnTop, ForkWay } from "../content/forks.ts";
import type { ChoiceItem, WorkbenchItem } from "../content/workshop.ts";
import { ChoiceScreen } from "./choice-screen.tsx";
import { useTexts } from "./texts.ts";

/** The choice between the two ways of a fork: the mechanic gives one for free, and sells the other one later. */
export function ForkChoiceScreen({
  items,
  greeting,
  under,
  later,
  onTake,
  onHover,
}: {
  items: readonly ChoiceItem[];
  /** What the mechanic says. */
  greeting: WorkshopGreeting;
  /** The way under this one, or null: the coating comes on top of his stones, the attachment on top of his barrel. */
  under: { fork: ForkOnTop; way: ForkWay } | null;
  /** The pollen for the other thing, in a later workshop. */
  later: number;
  onTake: (item: ChoiceItem) => void;
  onHover: (item: WorkbenchItem | null) => void;
}) {
  const texts = useTexts();
  return (
    <ChoiceScreen
      items={items}
      title={texts.choiceTitle}
      hint={texts.choiceRule(later)}
      line={under === null ? null : texts.forkOnTop[under.fork](texts.itemNames[under.way])}
      words={texts.workshopGreetings[greeting]}
      tags={{ free: texts.choiceFree, other: texts.choiceLater(later) }}
      take={{ label: texts.choiceTake, sound: "upgradeBought" }}
      onTake={onTake}
      onHover={onHover}
    />
  );
}
