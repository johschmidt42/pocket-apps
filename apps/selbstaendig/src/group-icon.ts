import type { ListName } from "./facts.ts";
import {
  Building2,
  Calculator,
  CreditCard,
  Folder,
  Globe,
  Handshake,
  House,
  Landmark,
  Receipt,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type GroupIconName =
  | "adviser"
  | "tax-office"
  | "tax"
  | "card"
  | "account"
  | "address"
  | "web"
  | "client"
  | "platform"
  | "other";

export const GROUP_ICONS: Record<GroupIconName, LucideIcon> = {
  adviser: Calculator,
  "tax-office": Landmark,
  tax: Receipt,
  card: CreditCard,
  account: Wallet,
  address: House,
  web: Globe,
  client: Building2,
  platform: Handshake,
  other: Folder,
};

/** The colors of the icon of a group: a light area in the color of the icon. */
export const GROUP_ICON_CLASSES: Record<GroupIconName, string> = {
  adviser: "bg-chart-7/15 text-chart-7",
  "tax-office": "bg-chart-2/15 text-chart-2",
  tax: "bg-chart-8/15 text-chart-8",
  card: "bg-chart-5/15 text-chart-5",
  account: "bg-chart-3/15 text-chart-3",
  address: "bg-chart-4/15 text-chart-4",
  web: "bg-chart-1/15 text-chart-1",
  client: "bg-chart-1/15 text-chart-1",
  platform: "bg-chart-6/15 text-chart-6",
  other: "bg-muted text-muted-foreground",
};

/** The first pattern that matches the title of a group gives its icon. */
const PATTERNS: readonly (readonly [RegExp, GroupIconName])[] = [
  [/berat|kanzlei/, "adviser"],
  [/finanzamt/, "tax-office"],
  [/steuer/, "tax"],
  [/karte/, "card"],
  [/konto|bank/, "account"],
  [/adress|wohn/, "address"],
  [/netz|web|online|profil|portal/, "web"],
];

/** The icon for a group, from words in its title. A group with an unknown title gets a folder. */
export function groupIconName(title: string): GroupIconName {
  const text = title.toLowerCase();
  return PATTERNS.find(([pattern]) => pattern.test(text))?.[1] ?? "other";
}

/** The icon of an item in the list `list`: a group gets it from its title, a partner from its list. */
export function listIconName(list: ListName, title: string): GroupIconName {
  if (list === "clients") return "client";
  if (list === "platforms") return "platform";
  return groupIconName(title);
}
