import { TabsContent } from "@pocket-apps/ui/components/tabs";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import type { News } from "../content/workshop.ts";
import { SHOP_PAGES, type ShopPage } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { MenuTabs } from "./menu-tabs.tsx";
import { NewsSticker } from "./news-sticker.tsx";
import { useTexts } from "./texts.ts";

/** What a tab says about its page: how many things the player can buy there now, and the news that lies there. */
export type PageSigns = { affordable: number; news: News | null };

/**
 * A tab of the bench is a tongue of the mat of its page, in the color of the mat (`MAT_COLORS`). The tabs stand close together
 * at the left: spread over the whole mat, each one looked like the title of the column under it (the user, 2026-12-22).
 */
const TAB =
  "min-h-[3.3cqw] flex-none rounded-t-[0.9cqw] border-0 px-[1.2cqw] pt-[0.7cqw] pb-[0.9cqw] opacity-75 after:hidden hover:opacity-100 data-[state=active]:opacity-100";
const TABS: Record<ShopPage, string> = {
  spitter: cn(TAB, "bg-[#2c4a3e] data-[state=active]:bg-[#2c4a3e]"),
  basics: cn(TAB, "bg-[#6b4d1c] data-[state=active]:bg-[#6b4d1c]"),
  specials: cn(TAB, "bg-[#5a2430] data-[state=active]:bg-[#5a2430]"),
  talismans: cn(TAB, "bg-[#2b3560] data-[state=active]:bg-[#2b3560]"),
  colors: cn(TAB, "bg-[#4a2c5e] data-[state=active]:bg-[#4a2c5e]"),
};

/**
 * The tabs over the bench of a large workshop (the user, 2026-12-22: the bench was too full): one page at a time lies on the
 * bench. A tab shows what waits on its page, thus the player does not miss it. The things (`children`) have their places in
 * the field: neither the tabs nor the page are a box for them.
 */
export function BenchPages({
  page,
  signs,
  gamepad,
  onPage,
  children,
}: {
  page: ShopPage;
  /** The pages that this workshop has. A page without an entry has no tab. */
  signs: ReadonlyMap<ShopPage, PageSigns>;
  gamepad: boolean;
  onPage: (page: ShopPage) => void;
  children: ReactNode;
}) {
  const texts = useTexts();
  const extras = Object.fromEntries(
    [...signs].map(([one, { affordable, news }]) => [
      one,
      <span key={one} className="flex items-center gap-[0.4cqw]">
        {affordable > 0 && (
          <>
            <span
              aria-hidden="true"
              className={cn(
                ACTION_FONT,
                "grid h-[1.6cqw] min-w-[1.6cqw] place-items-center rounded-full bg-[#2f7d23] px-[0.4cqw] text-[1.1cqw] leading-none tracking-normal text-white",
              )}
            >
              {affordable}
            </span>
            <span className="sr-only">({texts.affordable(affordable)})</span>
          </>
        )}
        {news !== null && (
          <>
            <NewsSticker news={news} small className="tracking-normal" />
            <span className="sr-only">({texts.newsLabels[news]})</span>
          </>
        )}
      </span>,
    ]),
  );
  return (
    <MenuTabs
      tabs={SHOP_PAGES.filter((one) => signs.has(one))}
      names={texts.benchPages}
      value={page}
      onChange={onPage}
      gamepad={gamepad}
      extras={extras}
      className="static block"
      barClassName="absolute bottom-[72.9%] left-[2.6%] border-b-0"
      tabClassNames={TABS}
    >
      {SHOP_PAGES.map((one) => (
        <TabsContent key={one} value={one} className="static">
          {one === page && children}
        </TabsContent>
      ))}
    </MenuTabs>
  );
}
