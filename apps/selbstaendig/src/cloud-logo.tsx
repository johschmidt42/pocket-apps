import type { CloudService } from "@pocket-apps/core/cloud-files";
import type { ComponentType } from "react";
import { DropboxLogo } from "./dropbox-logo.tsx";
import { OneDriveLogo } from "./onedrive-logo.tsx";

const LOGOS: Record<CloudService, ComponentType<{ className?: string }>> = {
  onedrive: OneDriveLogo,
  dropbox: DropboxLogo,
};

/** The logo of a cloud. Show the name of the cloud next to it. */
export function CloudLogo({ service, className }: { service: CloudService; className: string }) {
  const Logo = LOGOS[service];
  return <Logo className={className} />;
}
