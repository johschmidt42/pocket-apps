import type { UserConfig } from "vite";

/** The link from an app back to the launcher. */
export type BackLink = { href: string; label: string };

/** The info of one app. It comes from the app's package.json and pocket-apps.config.json. */
export type AppInfo = {
  /** Package name and file name, for example "app-ideen". */
  name: string;
  /** German display name (`pocketApp.title`). */
  title: string;
  /** App version as "major.minor", for example "1.2". `package.json` has "1.2.0". */
  version: string;
  /** German short description (`description`). */
  description: string;
  /** One emoji as the app icon (`pocketApp.emoji`). */
  emoji: string;
  /** True if the app has a data file (`pocketApp.stateful`). */
  stateful: boolean;
  /** True if the app needs the internet, for example for an external API (`pocketApp.network`). */
  network: boolean;
  /** True if the app has AI features with the API key of the user (`pocketApp.ai`). */
  ai: boolean;
  /** True if the app calls external APIs (`pocketApp.connect` is not empty). */
  apis: boolean;
  /**
   * The origins that the app may call: `pocketApp.connect`, plus the AI providers with `ai`, plus
   * the cloud storage with `stateful`. The build writes them into the Content Security Policy.
   */
  allowedOrigins: string[];
  /** The link back to the launcher, or `null` if it is off. */
  backLink: BackLink | null;
  /**
   * False: the installed app shows no header and no storage line, and it is dark (`pocketApp.installedHeader`). For a
   * game. True in all other apps.
   */
  installedHeader: boolean;
};

/** The APIs of the AI providers. Every app with "ai": true may call them. */
export declare const AI_ORIGINS: string[];

/** The cloud storage for the data. Every app with "stateful": true may call it. */
export declare const STORAGE_ORIGINS: string[];

/** The repository root folder. */
export declare const ROOT_DIR: string;

/** Reads and validates pocket-apps.config.json in the root folder. */
export declare function readRepoConfig(): { backLink: BackLink & { enabled: boolean } };

/** Reads the info of one app from its package.json and the repo config. */
export declare function readAppInfo(appDir: string): AppInfo;

/** Reads the info of all apps in apps/, sorted by title. */
export declare function listApps(): AppInfo[];

/**
 * Creates the Vite config for one app or the launcher. Pass `import.meta.url`.
 * `withAppList`: also define `__POCKET_APPS__` (launcher). `installable: false`: no web app
 * manifest (launcher). The build always adds the icons and the service worker.
 */
export declare function createAppConfig(
  configUrl: string,
  options?: { withAppList?: boolean; installable?: boolean },
): UserConfig;
