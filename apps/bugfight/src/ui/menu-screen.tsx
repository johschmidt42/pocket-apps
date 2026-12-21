import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, type ReactNode } from "react";
import { ACTION_FONT } from "./action-font.ts";
import { BackButton } from "./back-button.tsx";
import { MENU_PANEL, MENU_SCROLL } from "./choice-style.ts";

/**
 * A screen of the menus, for example the setup or the settings: one panel in the middle with a heading, and the
 * button "Back" at the top left. The panel stays above the bottom center: there, Seven waits, or the setup shows the
 * weapon. The figures at the sides stay free. With `picture`, the painted picture of the title is behind the panel.
 */
export function MenuScreen({
  title,
  onBack,
  wide = false,
  picture = false,
  children,
}: {
  title: string;
  /** True for a wide panel over the whole field, for a table. It covers the figures and Seven. */
  wide?: boolean;
  /**
   * True for the painted picture of the title behind a panel of a fixed size in the middle (the settings: the user,
   * 2026-12-21). The screen must be in `COVERING_SCREENS`: the 3D scene is not drawn behind it.
   */
  picture?: boolean;
  onBack: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <>
      <section
        aria-labelledby={titleId}
        className={cn(
          "absolute inset-0 flex items-center justify-center pt-[3cqw]",
          wide ? "pt-[5cqw] pb-[2cqw]" : picture ? "pb-[3cqw]" : "pb-[12cqw]",
          picture && "bg-[url(/src/ui/title/title.webp)] bg-cover bg-center",
        )}
      >
        <div
          className={cn(
            MENU_PANEL,
            "max-h-full",
            wide ? "w-[90cqw]" : picture ? "h-[38cqw] w-[62cqw]" : "w-[50cqw]",
          )}
        >
          <div className={MENU_SCROLL}>
            <h2
              id={titleId}
              className={cn(
                ACTION_FONT,
                "-skew-x-6 text-[2.3cqw] leading-none text-[#ffd83a] italic",
              )}
            >
              {title}
            </h2>
            {children}
          </div>
        </div>
      </section>
      <BackButton onBack={onBack} />
    </>
  );
}
