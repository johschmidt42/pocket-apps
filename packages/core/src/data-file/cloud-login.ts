// The login to a cloud storage (OneDrive, Dropbox): OAuth 2.0 with PKCE in the browser. There is
// no secret and no server. Each provider gives its addresses and fields (`CloudProvider`).
// The login always comes back to the start page of the site (`/pocket-apps/`). Then the app
// registration of a provider needs only one address per web address, also for new apps. The start
// page ends the login and goes back to the page of the app where the login started.
// A provider can also give access without being a storage, for example to the names of the files
// in OneDrive. Such a login runs in a window of its own: the page of the app stays as it is.
import { z } from "zod";
import { DataFileError } from "./errors.ts";
import { FOLDER_KEY, indexedDbStore, type KeyValueStore } from "./settings-store.ts";
import { xhrSend } from "./xhr-send.ts";

/** What the cloud code needs from the browser. Tests give fakes. */
export type CloudDeps = {
  /** Keeps the tokens and the picked storage. */
  store: KeyValueStore;
  /** Keeps the login while the page goes to the provider and back. */
  session: Pick<Storage, "getItem" | "setItem" | "removeItem">;
  fetch: typeof fetch;
  /** Sends a request and tells how much of the body is sent, from 0 to 1. See `xhrSend`. */
  sendWithProgress: typeof xhrSend;
  /** The address of the page. */
  address: () => string;
  /** Opens another page: the login of the provider, or the page of the app after the login. */
  navigate: (url: string) => void;
  /** Changes the address without a new page, for example to remove the login code. */
  replaceAddress: (url: string) => void;
  /** Opens a page in a new window. False: the browser blocked the window. */
  openWindow: (url: string) => boolean;
  /** Closes this window, if a page opened it. */
  closeWindow: () => void;
  now: () => number;
};

function browserDeps(): CloudDeps {
  return {
    store: indexedDbStore,
    session: window.sessionStorage,
    fetch: (input, init) => window.fetch(input, init),
    sendWithProgress: xhrSend,
    address: () => window.location.href,
    navigate: (url) => {
      window.location.assign(url);
    },
    replaceAddress: (url) => {
      window.history.replaceState(window.history.state, "", url);
    },
    openWindow: (url) => window.open(url, "_blank", "popup,width=520,height=680") !== null,
    closeWindow: () => {
      window.close();
    },
    now: () => Date.now(),
  };
}

/** The browser functions, with the fakes of a test instead of some of them. */
export function cloudDeps(overrides: Partial<CloudDeps> = {}): CloudDeps {
  return { ...browserDeps(), ...overrides };
}

/** A cloud service with OAuth 2.0 and PKCE: a storage, or one more access to a service. */
export type CloudProvider = {
  /** The name of the login in the settings of the browser. The kind of a storage is its name. */
  kind: string;
  /**
   * True: a login makes this provider the storage of the data folder. False: the login only gives
   * access to the service, and the storage stays.
   */
  storage: boolean;
  /** The name of the storage in messages: "OneDrive". */
  name: string;
  /** The company of the login in messages: "Microsoft". */
  company: string;
  /** The ID of the app registration. It is public, it is not a secret. */
  clientId: string;
  authorizeUrl: string;
  tokenUrl: string;
  /** More fields of the login request, for example the scope. */
  authorizeFields: Record<string, string>;
  /** Fields of the login request that show the list of accounts. */
  chooseAccountFields: Record<string, string>;
  /** More fields of a refresh of the tokens, for example the scope. */
  refreshFields: Record<string, string>;
};

const LOGIN_KEY = "pocket-apps-cloud-login";
/**
 * The field of the address that asks the start page for a login in a window of its own. It has
 * the kind of one provider, or the kinds of several, separated by commas: then the window runs the
 * logins one after the other.
 */
const LOGIN_PARAM = "login";
/** A login error on the start page, for the page of the app. */
const LOGIN_ERROR_KEY = "pocket-apps-cloud-login-error";

const tokenAnswerSchema = z.object({
  access_token: z.string(),
  // A refresh at Dropbox gives no new refresh token: the old one stays valid.
  refresh_token: z.string().optional(),
  expires_in: z.number(),
});
const tokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresAt: z.number(),
});
type Tokens = z.infer<typeof tokensSchema>;
const loginSchema = z.object({
  provider: z.string(),
  verifier: z.string(),
  state: z.string(),
  returnTo: z.string(),
  /** The kinds of the providers whose login comes next in the same window. */
  next: z.array(z.string()).optional(),
});

function tokenKey(provider: CloudProvider): string {
  return `${provider.kind}-tokens`;
}

function base64Url(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomText(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function challengeOf(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(hash));
}

/** The start page of the site: the folder of the page, without file name, query and hash. */
function startPageOf(address: string): string {
  return new URL(".", address).href;
}

/** The address without the query (the login code). The hash (a sub-page) stays. */
function withoutQuery(address: string): string {
  const url = new URL(address);
  url.search = "";
  return url.href;
}

/** A promise that never ends: the page leaves, so the code after it must not run. */
const stayOnPage = () => new Promise<never>(() => undefined);

const loginError = (message: string) => new DataFileError("cloud-login", message);
const failure = (message: string) => new DataFileError("cloud-failed", message);

/**
 * Sends a request. With `onProgress`, it tells how much of the body is sent. A failed connection
 * is a German error. A request that its signal aborted fails with the `AbortError`.
 */
async function send(
  deps: CloudDeps,
  name: string,
  url: string,
  init: RequestInit,
  onProgress?: (fraction: number) => void,
) {
  try {
    return await (onProgress
      ? deps.sendWithProgress(url, init, onProgress)
      : deps.fetch(url, init));
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw failure(`${name} ist nicht erreichbar. Prüfe deine Internetverbindung.`);
  }
}

/**
 * Gets tokens and keeps them. `null`: the provider does not accept the code or the refresh token
 * (400 or 401). Other failures, for example 503, are errors: the tokens stay.
 */
async function requestTokens(
  provider: CloudProvider,
  deps: CloudDeps,
  fields: Record<string, string>,
  refreshToken: string | null,
): Promise<Tokens | null> {
  const response = await send(deps, provider.name, provider.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: provider.clientId, ...fields }),
  });
  if (response.status === 400 || response.status === 401) return null;
  if (!response.ok) {
    throw failure(
      `Die Anmeldung bei ${provider.company} hat mit dem Fehler ${String(response.status)} geantwortet.`,
    );
  }
  const answer = tokenAnswerSchema.safeParse(await response.json().catch(() => null));
  const newRefreshToken = answer.success ? (answer.data.refresh_token ?? refreshToken) : null;
  if (!answer.success || newRefreshToken === null) {
    throw failure(`${provider.name} hat eine unerwartete Antwort geschickt.`);
  }
  const tokens: Tokens = {
    accessToken: answer.data.access_token,
    refreshToken: newRefreshToken,
    expiresAt: deps.now() + answer.data.expires_in * 1000,
  };
  await deps.store.set(tokenKey(provider), tokens);
  return tokens;
}

/** The login and the tokens of one provider. */
export type CloudSession = {
  provider: CloudProvider;
  /** "granted" with a valid login, else "prompt". */
  queryAccess: () => Promise<PermissionState>;
  /**
   * A request with the access token. Without a login, or after 401 (the login is not valid, the
   * tokens go away), it throws a German error. With `onProgress`, it tells how much of the body
   * is sent, from 0 to 1, for example for the bar of an upload.
   */
  request: (
    url: string,
    init?: RequestInit,
    onProgress?: (fraction: number) => void,
  ) => Promise<Response>;
  /**
   * Goes to the login of the provider. The promise does not end, because the page leaves.
   * `chooseAccount`: the provider shows the list of accounts, also if one account is logged in.
   * `next`: the kinds of the providers whose login comes after this one, in the same window.
   */
  startLogin: (options: { chooseAccount: boolean; next?: readonly string[] }) => Promise<never>;
  /**
   * Opens the start page in a new window, and the start page starts the login there (see
   * `startRequestedLogin`). The window closes after the login. This page stays as it is. Call it
   * in a click handler. `next`: the kinds of more providers that are not a storage: the window
   * gets their logins too, one after the other, so that one click gives all of them. False: the
   * browser blocked the window.
   */
  openLogin: (next?: readonly string[]) => boolean;
  /** Forgets the tokens, for example when the person picks another storage. */
  forget: () => Promise<void>;
  /** A German error of the storage, for example "OneDrive hat mit dem Fehler 503 geantwortet." */
  failure: (message: string) => DataFileError;
};

/** The session of one provider. `overrides` is only for tests. */
export function createCloudSession(
  provider: CloudProvider,
  overrides: Partial<CloudDeps> = {},
): CloudSession {
  const deps = cloudDeps(overrides);
  let refreshing: Promise<string | null> | null = null;

  const loginExpired = () =>
    loginError(
      `Deine Anmeldung bei ${provider.name} gilt nicht mehr. Lade die Seite neu und melde dich wieder an.`,
    );

  async function savedTokens(): Promise<Tokens | null> {
    const parsed = tokensSchema.safeParse(await deps.store.get(tokenKey(provider)));
    return parsed.success ? parsed.data : null;
  }

  async function refresh(tokens: Tokens): Promise<string | null> {
    const fields = {
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
      ...provider.refreshFields,
    };
    const fresh = await requestTokens(provider, deps, fields, tokens.refreshToken);
    if (!fresh) await deps.store.set(tokenKey(provider), null);
    return fresh?.accessToken ?? null;
  }

  /** A refresh of the tokens. Two requests at the same time use one refresh. */
  function refreshOnce(tokens: Tokens): Promise<string | null> {
    refreshing ??= refresh(tokens).finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  /** A valid access token, or `null` if the person must log in again. */
  async function accessToken(): Promise<string | null> {
    const tokens = await savedTokens();
    if (!tokens) return null;
    return tokens.expiresAt - 60_000 > deps.now() ? tokens.accessToken : refreshOnce(tokens);
  }

  function withToken(
    url: string,
    init: RequestInit,
    token: string,
    onProgress?: (fraction: number) => void,
  ): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return send(deps, provider.name, url, { ...init, headers }, onProgress);
  }

  return {
    provider,
    queryAccess: async () => ((await accessToken()) === null ? "prompt" : "granted"),
    async request(url, init = {}, onProgress) {
      const token = await accessToken();
      if (token === null) throw loginExpired();
      let response = await withToken(url, init, token, onProgress);
      // The provider rejects the token, for example because the clock of the device is wrong.
      // One refresh can fix it. Only if that fails, the person must log in again.
      const tokens = response.status === 401 ? await savedTokens() : null;
      const fresh = tokens ? await refreshOnce(tokens) : null;
      if (fresh !== null) response = await withToken(url, init, fresh, onProgress);
      if (response.status === 401) {
        await deps.store.set(tokenKey(provider), null);
        throw loginExpired();
      }
      return response;
    },
    async startLogin({ chooseAccount, next = [] }) {
      const verifier = randomText();
      const state = randomText();
      const address = deps.address();
      const login = { provider: provider.kind, verifier, state, returnTo: address, next };
      deps.session.setItem(LOGIN_KEY, JSON.stringify(login));
      const url = new URL(provider.authorizeUrl);
      url.search = new URLSearchParams({
        client_id: provider.clientId,
        response_type: "code",
        redirect_uri: startPageOf(address),
        state,
        code_challenge: await challengeOf(verifier),
        code_challenge_method: "S256",
        ...provider.authorizeFields,
        ...(chooseAccount && provider.chooseAccountFields),
      }).toString();
      deps.navigate(url.href);
      return stayOnPage();
    },
    openLogin: (next = []) => {
      const url = new URL(startPageOf(deps.address()));
      url.searchParams.set(LOGIN_PARAM, [provider.kind, ...next].join(","));
      return deps.openWindow(url.href);
    },
    forget: () => deps.store.set(tokenKey(provider), null),
    failure,
  };
}

/**
 * Starts the login that another page asked for with `openLogin()`: the address of the start page
 * has the kind of a provider that is not a storage. Then the promise does not end, because the
 * page goes to the provider. Does nothing on a normal visit, and nothing on the page of an app:
 * a link to an app must not start a login. `overrides` is only for tests.
 */
export async function startRequestedLogin(
  providers: readonly CloudProvider[],
  overrides: Partial<CloudDeps> = {},
): Promise<void> {
  const deps = cloudDeps(overrides);
  const address = deps.address();
  if (withoutQuery(address) !== startPageOf(address)) return;
  const [kind, ...next] = (new URL(address).searchParams.get(LOGIN_PARAM) ?? "").split(",");
  const provider = providers.find((item) => !item.storage && item.kind === kind);
  if (provider) {
    await createCloudSession(provider, overrides).startLogin({ chooseAccount: false, next });
  }
}

/**
 * Ends a login when a provider sent the person back to this page. Then a provider that is a
 * storage is the picked storage. If the login started on another page, the promise does not end:
 * the page goes back there, also after a failed login. Then that page throws the error. After the
 * login of a provider that is not a storage, the window starts the next login of the list, if
 * there is one; after the last one, or after a failed one, the window closes: the page that
 * opened it goes on. Does nothing on a normal visit. `overrides` is only for tests.
 */
export async function finishCloudLogin(
  providers: readonly CloudProvider[],
  overrides: Partial<CloudDeps> = {},
): Promise<void> {
  const deps = cloudDeps(overrides);
  // A login that failed on the start page: this page shows the error.
  const earlierError = deps.session.getItem(LOGIN_ERROR_KEY);
  deps.session.removeItem(LOGIN_ERROR_KEY);
  if (earlierError !== null) throw loginError(earlierError);

  const address = deps.address();
  const params = new URL(address).searchParams;
  if (!params.has("code") && !params.has("error")) return;
  const text = deps.session.getItem(LOGIN_KEY);
  deps.session.removeItem(LOGIN_KEY);
  const parsed = loginSchema.safeParse(parseJson(text));
  const login = parsed.success ? parsed.data : null;
  // The code works only once. It must not stay in the address or in the browser history.
  deps.replaceAddress(withoutQuery(address));
  const provider = providers.find((item) => item.kind === login?.provider) ?? null;
  // A login without a storage never goes to another page: it runs in a window of its own.
  const elsewhere =
    login !== null &&
    provider?.storage !== false &&
    withoutQuery(login.returnTo) !== withoutQuery(address);
  let redeemed = false;
  try {
    await redeemCode(
      params,
      address,
      provider,
      login?.state === params.get("state") ? login : null,
    );
    redeemed = true;
  } catch (error) {
    if (!elsewhere || !(error instanceof DataFileError)) throw error;
    deps.session.setItem(LOGIN_ERROR_KEY, error.message);
  } finally {
    // A login without a storage goes on with the next login of its list in the same window. After
    // the last one, or after a failed one, the window closes: the page that opened it looks for
    // the login.
    if (provider?.storage === false) {
      const [kind, ...next] = redeemed ? (login?.next ?? []) : [];
      const following = providers.find((item) => !item.storage && item.kind === kind);
      if (following) {
        await createCloudSession(following, overrides).startLogin({ chooseAccount: false, next });
      } else {
        deps.closeWindow();
      }
    }
  }
  if (elsewhere) {
    deps.navigate(login.returnTo);
    await stayOnPage();
  }

  /** Gets the tokens for the code in the address. Throws a German error if it fails. */
  async function redeemCode(
    answer: URLSearchParams,
    page: string,
    from: CloudProvider | null,
    fitting: { verifier: string } | null,
  ): Promise<void> {
    const name = from?.name ?? "dem Speicherdienst";
    const code = answer.get("code");
    if (code === null) {
      const error = String(answer.get("error"));
      throw loginError(
        error === "access_denied"
          ? `Du hast die Anmeldung bei ${name} abgebrochen.`
          : `Die Anmeldung bei ${name} hat nicht geklappt: ${answer.get("error_description") ?? error}`,
      );
    }
    if (from === null || fitting === null) {
      throw loginError("Die Antwort passt nicht zu deiner Anmeldung. Versuche es noch einmal.");
    }
    const fields = {
      grant_type: "authorization_code",
      code,
      redirect_uri: startPageOf(page),
      code_verifier: fitting.verifier,
    };
    if (!(await requestTokens(from, deps, fields, null))) {
      throw loginError(`Die Anmeldung bei ${name} hat nicht geklappt. Versuche es noch einmal.`);
    }
    if (!from.storage) return;
    await deps.store.set(FOLDER_KEY, from.kind);
    // Only the picked storage keeps a login. A login that is not a storage stays.
    for (const other of providers) {
      if (other !== from && other.storage) await deps.store.set(tokenKey(other), null);
    }
  }
}

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? "null");
  } catch {
    return null;
  }
}
