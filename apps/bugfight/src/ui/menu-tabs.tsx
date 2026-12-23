import { isOneOf } from "@pocket-apps/core/one-of";
import { Tabs, TabsList, TabsTrigger } from "@pocket-apps/ui/components/tabs";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { PadButton } from "./pad-button.tsx";
import { useUiSound } from "./ui-sound.ts";

/**
 * A tab of a menu: a tab of a file over a line, not a board of wood (the user, 2026-12-21: the tabs looked the same as
 * the buttons in them). The open tab is gold and has a bar under it. The shadcn tab has its own size, colors and
 * height: these classes replace them.
 */
const TAB = cn(
  ACTION_FONT,
  "relative h-auto rounded-t-[0.6cqw] rounded-b-none border-[0.15cqw] border-b-0 border-solid border-transparent bg-transparent px-[0.8cqw] pt-[0.55cqw] pb-[0.45cqw] text-[1.35cqw] leading-none font-normal tracking-[0.06em] text-[#e6d2ad] shadow-none hover:text-[#ffd83a]",
  "data-[state=active]:border-[#ffb02e]/60 data-[state=active]:bg-[#ffb02e]/15 data-[state=active]:text-[#ffd83a] data-[state=active]:shadow-none",
  // The bar under the open tab lies on the line under all tabs.
  "after:absolute after:inset-x-[0.5cqw] after:-bottom-[0.25cqw] after:h-[0.3cqw] after:rounded-full after:bg-[#ffd83a] after:opacity-0 data-[state=active]:after:opacity-100",
);

/**
 * The tabs of a menu screen (the settings, the setup of the free play): a row of tabs over a line, and the content of
 * the open tab under it. The arrow keys move from tab to tab. With a gamepad, LB and RB do it (`gamepad-menu.ts`),
 * and the row shows them at its ends. The content is the `TabsContent` of each tab, from `@pocket-apps/ui`.
 */
export function MenuTabs<Tab extends string>({
  tabs,
  names,
  value,
  onChange,
  gamepad,
  extras,
  className,
  barClassName,
  tabClassNames,
  closed,
  onlyShoulders,
  children,
}: {
  tabs: readonly Tab[];
  /** The name of each tab on the screen. */
  names: Record<Tab, string>;
  value: Tab;
  onChange: (tab: Tab) => void;
  /** True while the player uses a gamepad: the row shows LB and RB. */
  gamepad: boolean;
  /** What stands behind the name of a tab, for example how many things the player can buy there. */
  extras?: Partial<Record<Tab, ReactNode>>;
  className?: string;
  /** The classes of the row of tabs, for example its place. */
  barClassName?: string;
  /** The classes of each tab, for example its color. */
  tabClassNames?: Record<Tab, string>;
  /** The tabs that the player cannot open now. */
  closed?: ReadonlySet<Tab>;
  /** With a gamepad, only LB and RB open a tab: the cross and the stick do not reach the row (`gamepad-menu.ts`). */
  onlyShoulders?: boolean;
  children: ReactNode;
}) {
  const play = useUiSound();
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        if (!isOneOf(tabs, next) || next === value) return;
        play("uiChoice");
        onChange(next);
      }}
      className={cn("gap-[0.8cqw]", className)}
    >
      <div
        data-no-pad={onlyShoulders ? "" : undefined}
        className={cn(
          "flex items-end gap-[0.6cqw] border-b-[0.2cqw] border-[#ffb02e]/50",
          barClassName,
        )}
      >
        {gamepad && (
          <span className="pb-[0.5cqw]">
            <PadButton part="lb" />
          </span>
        )}
        <TabsList className="flex h-auto w-full items-end gap-[0.4cqw] rounded-none bg-transparent p-0 group-data-horizontal/tabs:h-auto">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab}
              value={tab}
              disabled={closed?.has(tab)}
              className={cn(TAB, tabClassNames?.[tab])}
            >
              {names[tab]}
              {extras?.[tab]}
            </TabsTrigger>
          ))}
        </TabsList>
        {gamepad && (
          <span className="pb-[0.5cqw]">
            <PadButton part="rb" />
          </span>
        )}
      </div>
      {children}
    </Tabs>
  );
}
