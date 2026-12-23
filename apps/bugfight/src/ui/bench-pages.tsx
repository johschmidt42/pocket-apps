import { TabsContent } from "@pocket-apps/ui/components/tabs";
import { cn } from "@pocket-apps/ui/lib/utils";
import type { ReactNode } from "react";
import type { News } from "../content/workshop.ts";
import { SHOP_PAGES, type PageSale, type ShopPage } from "../render/bench-places.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ClosedMark } from "./closed-mark.tsx";
import { MenuTabs } from "./menu-tabs.tsx";
import { NewsSticker } from "./news-sticker.tsx";
import { useTexts } from "./texts.ts";

/**
 * What a tab says about its page: how many things the player can buy there now, the news that lies there, and whether something
 * is for sale there at all.
 */
export type PageSigns = { affordable: number; news: News | null; sale: PageSale };

/**
 * A tab of the bench is a tongue of the leather mat of its page, in the color of the mat (`MAT_COLORS`), with the same weave and
 * the same seam (the user, 2026-12-22: "tabs are nice but could be visually better"). The open tab is higher and runs into its mat.
 * The other ones are lower and in the shade, as if they stick out from behind it. The tabs stand close together at the left:
 * spread over the whole mat, each one looked like the title of the column under it (the user, 2026-12-22).
 */
const TAB = cn(
  "h-[3.1cqw] flex-none gap-[0.5cqw] rounded-t-[0.9cqw] border-0 px-[1.3cqw] pt-[0.75cqw] pb-[0.35cqw] after:hidden",
  "bg-[linear-gradient(180deg,rgb(255_235_200/0.16),transparent_60%),repeating-linear-gradient(45deg,rgb(255_255_255/0.05)_0_1px,transparent_1px_0.4cqw),repeating-linear-gradient(-45deg,rgb(0_0_0/0.09)_0_1px,transparent_1px_0.4cqw)]",
  // The seam goes round three sides: at the bottom, the leather goes on.
  "before:pointer-events-none before:absolute before:inset-x-[0.5cqw] before:top-[0.5cqw] before:bottom-0 before:rounded-t-[0.55cqw] before:border-[0.15cqw] before:border-b-0 before:border-dashed before:border-[#ffe2a0]/35",
  "shadow-[inset_0_-1cqw_0.8cqw_-0.5cqw_rgb(0_0_0/0.55),0.25cqw_0_0.4cqw_rgb(15_6_0/0.4)] brightness-[0.82] hover:brightness-110",
  "data-[state=active]:-mb-[0.45cqw] data-[state=active]:h-[4.15cqw] data-[state=active]:pb-[0.8cqw] data-[state=active]:shadow-[inset_0_0.12cqw_0_rgb(255_235_200/0.35),0.3cqw_-0.1cqw_0.6cqw_rgb(15_6_0/0.45)] data-[state=active]:brightness-100 data-[state=active]:before:border-[#ffe2a0]/65",
  // A closed tab: it is pushed in behind the mat, its color is faded, and its seam is gone.
  "disabled:h-[2.35cqw] disabled:pt-[0.45cqw] disabled:text-[1.1cqw] disabled:text-[#e6d2ad]/60 disabled:opacity-100 disabled:brightness-[0.72] disabled:saturate-[0.65] disabled:before:hidden",
);
const TABS: Record<ShopPage, string> = {
  spitter: cn(TAB, "bg-[#2c4a3e] data-[state=active]:bg-[#335144]"),
  basics: cn(TAB, "bg-[#6b4d1c] data-[state=active]:bg-[#7a5b2a]"),
  specials: cn(TAB, "bg-[#5a2430] data-[state=active]:bg-[#6b343f]"),
  talismans: cn(TAB, "bg-[#2b3560] data-[state=active]:bg-[#3b466f]"),
  colors: cn(TAB, "bg-[#4a2c5e] data-[state=active]:bg-[#5a3c6c]"),
};

/**
 * The tabs over the bench of a large workshop (the user, 2026-12-22: the bench was too full): one page at a time lies on the
 * bench. A tab shows what waits on its page, thus the player does not miss it. The things (`children`) have their places in
 * the field: neither the tabs nor the page are a box for them.
 *
 * A page with nothing to buy is closed (the user, 2026-12-22): its tab has a check mark, or a lock when a later workshop sells
 * more. The gear is the place to change what Seven uses. The open page stays open after the last thing on it is bought, until the
 * player leaves it.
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
    [...signs].map(([one, { affordable, news, sale }]) => [
      one,
      <span key={one} className="flex items-center gap-[0.4cqw]">
        {sale !== "open" && <ClosedMark sale={sale} />}
        {affordable > 0 && (
          <>
            <span
              aria-hidden="true"
              className={cn(
                ACTION_FONT,
                "grid h-[1.6cqw] min-w-[1.6cqw] place-items-center rounded-full border-[0.12cqw] border-[#c9f0a8]/60 bg-[#2f7d23] px-[0.35cqw] text-[1.1cqw] leading-none tracking-normal text-white",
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
  const closed = new Set(
    [...signs].flatMap(([one, { sale }]) => (one !== page && sale !== "open" ? [one] : [])),
  );
  return (
    <MenuTabs
      tabs={SHOP_PAGES.filter((one) => signs.has(one))}
      names={texts.benchPages}
      value={page}
      onChange={onPage}
      gamepad={gamepad}
      extras={extras}
      closed={closed}
      onlyShoulders
      className="static block"
      barClassName="absolute bottom-[73.78%] left-[2.6%] border-b-0"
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
