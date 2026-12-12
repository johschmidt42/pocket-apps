import { cn } from "@pocket-apps/ui/lib/utils";
import { Link2 } from "lucide-react";
import type { ComponentType } from "react";
import { DropboxLogo } from "./dropbox-logo.tsx";
import { sourceKind, type SourceKind } from "./sources.ts";
import { GoogleDriveLogo } from "./google-drive-logo.tsx";
import { OneDriveLogo } from "./onedrive-logo.tsx";

/** The symbol of each place: the logo of a cloud, an icon for the others. */
const ICONS: Record<SourceKind, ComponentType<{ className?: string }>> = {
  onedrive: OneDriveLogo,
  "google-drive": GoogleDriveLogo,
  dropbox: DropboxLogo,
  other: Link2,
};

/** The color of an icon. A logo has its own colors. */
const COLORS: Record<SourceKind, string> = {
  onedrive: "",
  "google-drive": "",
  dropbox: "",
  other: "text-muted-foreground",
};

/** The symbol of the place where a link goes: OneDrive, Google Drive, Dropbox or another address. */
export function SourceIcon({ link, className }: { link: string; className?: string }) {
  const kind = sourceKind(link);
  const Icon = ICONS[kind];
  return <Icon aria-hidden className={cn(COLORS[kind], className)} />;
}
