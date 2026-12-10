import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createCloudSession,
  finishCloudLogin,
  startRequestedLogin,
  type CloudDeps,
} from "../data-file/cloud-login.ts";
import { DataFileError } from "../data-file/errors.ts";
import { ONEDRIVE } from "../data-file/onedrive-folder.ts";
import type { KeyValueStore } from "../data-file/settings-store.ts";
import {
  browserOneDriveFiles,
  createOneDriveFiles,
  oneDriveFileId,
  oneDriveFileName,
} from "./files.ts";
import { ONEDRIVE_FILES, ONEDRIVE_UPLOAD } from "../data-file/onedrive-files-login.ts";

const DRIVE = "https://graph.microsoft.com/v1.0/me/drive";
const START_PAGE = "https://example.org/pocket-apps/";
const APP_PAGE = "https://example.org/pocket-apps/selbstaendig.html#c1";
const LOGIN_PAGE = `${START_PAGE}?login=onedrive-files`;
/** The window of one click: the login to read, then the login to upload. */
const BOTH_LOGINS = `${START_PAGE}?login=onedrive-files%2Conedrive-upload`;
const VALID_TOKENS = { accessToken: "access", refreshToken: "refresh", expiresAt: 9_999_999 };

function memoryStore(): KeyValueStore & { values: Map<string, unknown> } {
  const values = new Map<string, unknown>();
  return {
    values,
    get: (key) => Promise.resolve(values.get(key)),
    set: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
  };
}

/** One answer of the fake Graph: a status and a body, by the start of the address. */
type Answers = Record<string, { status?: number; body: unknown }>;

function setup(options: { address?: string; tokens?: unknown; answers?: Answers } = {}) {
  const store = memoryStore();
  store.values.set("onedrive-files-tokens", "tokens" in options ? options.tokens : VALID_TOKENS);
  store.values.set("onedrive-upload-tokens", "tokens" in options ? options.tokens : VALID_TOKENS);
  const page = { address: options.address ?? APP_PAGE };
  const requests: string[] = [];
  const answers = options.answers ?? {};
  const fetch = vi.fn((...args: [input: string | URL | Request, init?: RequestInit]) => {
    const [input] = args;
    const url = decodeURIComponent(input instanceof Request ? input.url : input.toString());
    requests.push(url);
    if (url.startsWith("https://login.microsoftonline.com/")) {
      return Promise.resolve(
        Response.json({ access_token: "new", refresh_token: "refresh", expires_in: 3600 }),
      );
    }
    const answer = Object.entries(answers).find(([start]) => url.startsWith(start))?.[1];
    return Promise.resolve(
      answer
        ? new Response(JSON.stringify(answer.body), { status: answer.status ?? 200 })
        : new Response("missing", { status: 404 }),
    );
  });
  const deps = {
    store,
    session: window.sessionStorage,
    fetch,
    // An upload tells its progress: half, then all. It sends like `fetch`.
    sendWithProgress: vi.fn(
      (url: string, init: RequestInit, onProgress: (part: number) => void) => {
        onProgress(0.5);
        onProgress(1);
        return fetch(url, init);
      },
    ),
    address: () => page.address,
    navigate: vi.fn(),
    replaceAddress: vi.fn((url: string) => {
      page.address = url;
    }),
    openWindow: vi.fn(() => true),
    closeWindow: vi.fn(),
    now: () => 1_000_000,
  } satisfies CloudDeps;
  return { deps, store, requests, files: createOneDriveFiles(deps) };
}

function graphItem(name: string, more: object = {}) {
  return {
    id: `id-${name}`,
    name,
    webUrl: `https://onedrive.live.com?id=${name}`,
    file: {},
    parentReference: { path: "/drive/root:" },
    ...more,
  };
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("the files in OneDrive", () => {
  it("has access with a valid login, and none without tokens", async () => {
    expect(await setup().files.hasAccess()).toBe(true);
    expect(await setup({ tokens: null }).files.hasAccess()).toBe(false);
  });

  it("lists the top folder: the folders first, each kind by name, with the folder as text", async () => {
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/root/children`]: {
          body: {
            value: [
              graphItem("Zeugnis.pdf"),
              graphItem("Work", { file: undefined, folder: { childCount: 2 } }),
              graphItem("ausgaben.xlsx", {
                parentReference: { path: "/drive/root:/Dokumente/Briefe%202024" },
              }),
              graphItem("Dokumente", { file: undefined, folder: {} }),
              // A notebook is no folder and no file.
              graphItem("Notizbuch", { file: undefined }),
              // A special item of another shape, for example the personal vault without a web
              // address, does not stop the list.
              { id: "vault", name: "Persönlicher Tresor", folder: {} },
              "kein Eintrag",
            ],
          },
        },
      },
    });

    const items = await files.list(null);

    expect(items).toEqual([
      {
        id: "id-Dokumente",
        name: "Dokumente",
        kind: "folder",
        link: "https://onedrive.live.com?id=Dokumente",
        folder: "/",
      },
      expect.objectContaining({ name: "Work", kind: "folder" }),
      expect.objectContaining({
        name: "ausgaben.xlsx",
        kind: "file",
        folder: "/Dokumente/Briefe 2024",
      }),
      expect.objectContaining({ name: "Zeugnis.pdf", kind: "file", folder: "/" }),
    ]);
    expect(requests).toEqual([
      `${DRIVE}/root/children?$select=id,name,folder,file,webUrl,parentReference&$top=200&$orderby=name`,
    ]);
  });

  it("lists a folder by its ID, and keeps a folder text that it cannot decode", async () => {
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/items/A!s1/children`]: {
          body: {
            value: [
              graphItem("a.pdf", { parentReference: { path: "/drive/root:/100%" } }),
              graphItem("b.pdf", { parentReference: {} }),
              graphItem("c.pdf", { parentReference: undefined }),
            ],
          },
        },
      },
    });

    const items = await files.list("A!s1");

    expect(items.map((item) => item.folder)).toEqual(["/100%", "", ""]);
    expect(requests[0]).toContain("/items/A!s1/children?");
  });

  it("reads all pages of a long folder, but not more than five", async () => {
    const page = (number: number) => ({
      body: {
        value: [graphItem(`file-${String(number)}.pdf`)],
        "@odata.nextLink": `${DRIVE}/next/${String(number + 1)}`,
      },
    });
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/root/children`]: page(1),
        [`${DRIVE}/next/2`]: page(2),
        [`${DRIVE}/next/3`]: page(3),
        [`${DRIVE}/next/4`]: page(4),
        [`${DRIVE}/next/5`]: page(5),
        [`${DRIVE}/next/6`]: page(6),
      },
    });

    const items = await files.list(null);

    expect(items.map((item) => item.name)).toEqual([
      "file-1.pdf",
      "file-2.pdf",
      "file-3.pdf",
      "file-4.pdf",
      "file-5.pdf",
    ]);
    expect(requests).toHaveLength(5);
  });

  it("sends the access token only to Graph, not to another address of an answer", async () => {
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/root/children`]: {
          body: { value: [graphItem("a.pdf")], "@odata.nextLink": "https://example.org/next" },
        },
      },
    });

    expect(await files.list(null)).toHaveLength(1);
    expect(requests).toHaveLength(1);
  });

  it("searches in all folders, with a quote in the text doubled, and keeps the order of OneDrive", async () => {
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/root/search`]: {
          body: {
            value: [
              graphItem("Anna's Brief.pdf"),
              graphItem("Anna", { file: undefined, folder: {} }),
              graphItem("Annas Abrechnung.pdf"),
            ],
          },
        },
      },
    });

    const items = await files.search("Anna's");

    expect(items.map((item) => item.name)).toEqual([
      "Anna's Brief.pdf",
      "Anna",
      "Annas Abrechnung.pdf",
    ]);
    expect(requests[0]).toBe(
      `${DRIVE}/root/search(q='Anna''s')?$select=id,name,folder,file,webUrl,parentReference&$top=50`,
    );
  });

  it("gives German errors for a failure and for an answer of an unexpected shape", async () => {
    const failed = setup({ answers: { [`${DRIVE}/root/children`]: { status: 503, body: {} } } });
    await expect(failed.files.list(null)).rejects.toThrow(
      "OneDrive hat mit dem Fehler 503 geantwortet.",
    );

    const odd = setup({ answers: { [`${DRIVE}/root/children`]: { body: { items: [] } } } });
    await expect(odd.files.list(null)).rejects.toThrow(
      "OneDrive hat eine unerwartete Antwort geschickt.",
    );

    const noJson = setup();
    noJson.deps.fetch.mockResolvedValue(new Response("<html>"));
    await expect(noJson.files.list(null)).rejects.toBeInstanceOf(DataFileError);
  });
});

describe("a file by the ID in its link", () => {
  const LINK = "https://onedrive.live.com?cid=ABC&id=ABC!s1f2e";

  it("takes the ID of the links of the dialog and of the address bar of OneDrive", () => {
    expect(oneDriveFileId(LINK)).toBe("ABC!s1f2e");
    expect(
      oneDriveFileId("https://www.onedrive.live.com/?id=ABC%21390&cid=ABC&parId=ABC%21s9&o=OneUp"),
    ).toBe("ABC!390");
  });

  it("finds no ID in a link from Teilen, a link without ID, another host or no address", () => {
    for (const link of [
      "https://1drv.ms/b/c/abc/xyz",
      "https://onedrive.live.com/?cid=ABC",
      "https://onedrive.live.com/?cid=ABC&id=",
      "http://onedrive.live.com/?id=ABC!s1",
      "https://onedrive.live.com.example.org/?id=ABC!s1",
      "kein Link",
    ]) {
      expect(oneDriveFileId(link)).toBeNull();
    }
    expect(setup().files.canFind("https://1drv.ms/b/c/abc/xyz")).toBe(false);
    expect(setup().files.canFind(LINK)).toBe(true);
  });

  it("finds the file as it is now: its name and its folder", async () => {
    const { files, requests } = setup({
      answers: {
        [`${DRIVE}/items/ABC!s1f2e`]: {
          body: graphItem("Bescheid neu.pdf", {
            parentReference: { path: "/drive/root:/Steuer/2024" },
          }),
        },
      },
    });

    expect(await files.find(LINK)).toMatchObject({
      name: "Bescheid neu.pdf",
      kind: "file",
      folder: "/Steuer/2024",
    });
    expect(requests).toEqual([
      `${DRIVE}/items/ABC!s1f2e?$select=id,name,folder,file,webUrl,parentReference,deleted`,
    ]);
  });

  it("finds nothing for a file that is gone, in the recycle bin or of another kind", async () => {
    const gone = setup();
    expect(await gone.files.find(LINK)).toBeNull();

    const deleted = setup({
      answers: { [`${DRIVE}/items/`]: { body: graphItem("a.pdf", { deleted: { state: "x" } }) } },
    });
    expect(await deleted.files.find(LINK)).toBeNull();

    const notebook = setup({
      answers: { [`${DRIVE}/items/`]: { body: graphItem("Notizbuch", { file: undefined }) } },
    });
    expect(await notebook.files.find(LINK)).toBeNull();
  });

  it("gives German errors for a link without ID, a failure and an answer of an unexpected shape", async () => {
    await expect(setup().files.find("https://1drv.ms/b/abc")).rejects.toThrow(
      "Dieser Link hat keine ID einer Datei in OneDrive.",
    );

    const failed = setup({ answers: { [`${DRIVE}/items/`]: { status: 503, body: {} } } });
    await expect(failed.files.find(LINK)).rejects.toThrow(
      "OneDrive hat mit dem Fehler 503 geantwortet.",
    );

    const odd = setup({ answers: { [`${DRIVE}/items/`]: { body: { value: [] } } } });
    await expect(odd.files.find(LINK)).rejects.toThrow(
      "OneDrive hat eine unerwartete Antwort geschickt.",
    );

    const noJson = setup();
    noJson.deps.fetch.mockResolvedValue(new Response("<html>"));
    await expect(noJson.files.find(LINK)).rejects.toBeInstanceOf(DataFileError);
  });
});

describe("an upload into the app folder", () => {
  const UPLOAD = `${DRIVE}/special/approot:/selbstaendig/Dokumente/`;

  it("puts the file into the folder, lets OneDrive rename it, and gives the new file", async () => {
    const { files, deps, requests } = setup({
      answers: {
        [UPLOAD]: {
          status: 201,
          body: graphItem("Brief 1.pdf", {
            parentReference: { path: "/drive/root:/Apps/Pocket Apps/selbstaendig/Dokumente" },
          }),
        },
      },
    });
    const file = new File(["%PDF"], "Brief.pdf", { type: "application/pdf" });

    const item = await files.upload(file, "selbstaendig/Dokumente/");

    expect(item).toMatchObject({
      name: "Brief 1.pdf",
      kind: "file",
      folder: "/Apps/Pocket Apps/selbstaendig/Dokumente",
    });
    expect(requests).toEqual([
      `${UPLOAD}Brief.pdf:/content?@microsoft.graph.conflictBehavior=rename`,
    ]);
    const [, init] = deps.fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.method).toBe("PUT");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/pdf");
    expect(init.body).toBe(file);
  });

  it("sends a file without a type as bytes, with its name encoded", async () => {
    const { files, deps } = setup({
      answers: { [`${DRIVE}/special/approot:/a/`]: { body: graphItem("Notiz #1") } },
    });

    await files.upload(new File(["x"], "Notiz #1"), "a");

    const [url, init] = deps.fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/approot:/a/Notiz%20%231:/content");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/octet-stream");
  });

  it("replaces the signs that OneDrive forbids in a name", async () => {
    expect(oneDriveFileName('Rechnung 3/2026: "Mai" <neu>?*|\\x.pdf')).toBe(
      "Rechnung 3_2026_ _Mai_ _neu_____x.pdf",
    );
    expect(oneDriveFileName("Notiz. . ")).toBe("Notiz");
    expect(oneDriveFileName("...")).toBe("Datei");
    expect(oneDriveFileName("Brief.pdf")).toBe("Brief.pdf");

    const { files, requests } = setup({
      answers: { [`${DRIVE}/special/approot:/a/`]: { body: graphItem("Rechnung 3_2026.pdf") } },
    });
    await files.upload(new File(["x"], "Rechnung 3/2026.pdf"), "a");
    expect(requests[0]).toContain("/approot:/a/Rechnung 3_2026.pdf:/content");
  });

  it("tells the progress of the upload, and stops on a signal without a German error", async () => {
    const { files, deps } = setup({
      answers: { [`${DRIVE}/special/approot:/a/`]: { body: graphItem("a.pdf") } },
    });
    const onProgress = vi.fn();
    await files.upload(new File(["x"], "a.pdf"), "a", { onProgress });
    expect(onProgress.mock.calls).toEqual([[0.5], [1]]);
    // Without a listener, the upload goes on as well.
    await files.upload(new File(["x"], "a.pdf"), "a");

    const controller = new AbortController();
    deps.sendWithProgress.mockImplementation((_url, init) => {
      expect(init.signal).toBe(controller.signal);
      return Promise.reject(new DOMException("aborted", "AbortError"));
    });
    const stopped = files.upload(new File(["x"], "a.pdf"), "a", { signal: controller.signal });
    await expect(stopped).rejects.toMatchObject({ name: "AbortError" });
    await expect(stopped).rejects.not.toBeInstanceOf(DataFileError);

    deps.sendWithProgress.mockRejectedValue(new TypeError("offline"));
    await expect(files.upload(new File(["x"], "a.pdf"), "a")).rejects.toThrow(
      "OneDrive ist nicht erreichbar. Prüfe deine Internetverbindung.",
    );
  });

  it("asks for a new login when the login has no write access", async () => {
    const { files, store } = setup({ answers: { [UPLOAD]: { status: 403, body: {} } } });

    await expect(files.upload(new File(["x"], "a.pdf"), "selbstaendig/Dokumente")).rejects.toThrow(
      "Zum Hochladen braucht die App eine neue Erlaubnis. Melde dich noch einmal an.",
    );
    expect(store.values.get("onedrive-upload-tokens")).toBeNull();
    expect(await files.uploadLogin.hasAccess()).toBe(false);
    // The login to read the files stays.
    expect(await files.hasAccess()).toBe(true);
  });

  it("gives German errors for a large file, a failure and an answer of an unexpected shape", async () => {
    const large = new File(["x"], "gross.mp4");
    Object.defineProperty(large, "size", { value: 251 * 1024 * 1024 });
    const { files, requests } = setup();
    await expect(files.upload(large, "a")).rejects.toThrow("Die Datei ist größer als 250 MB.");
    expect(requests).toEqual([]);

    const failed = setup({ answers: { [UPLOAD]: { status: 507, body: {} } } });
    await expect(
      failed.files.upload(new File(["x"], "a.pdf"), "selbstaendig/Dokumente"),
    ).rejects.toThrow("OneDrive hat mit dem Fehler 507 geantwortet.");

    for (const body of [{ id: "x" }, graphItem("Notizbuch", { file: undefined })]) {
      const odd = setup({ answers: { [UPLOAD]: { body } } });
      await expect(
        odd.files.upload(new File(["x"], "a.pdf"), "selbstaendig/Dokumente"),
      ).rejects.toThrow("OneDrive hat eine unerwartete Antwort geschickt.");
    }

    const noJson = setup();
    noJson.deps.fetch.mockResolvedValue(new Response("<html>"));
    await expect(noJson.files.upload(new File(["x"], "a.pdf"), "a")).rejects.toThrow(
      "OneDrive hat eine unerwartete Antwort geschickt.",
    );
  });
});

describe("the login for the upload", () => {
  it("is a login of its own, with write access to the app folder only", async () => {
    const { deps } = setup({ address: `${START_PAGE}?login=onedrive-upload` });
    expect(await setup().files.uploadLogin.hasAccess()).toBe(true);
    expect(await setup({ tokens: null }).files.uploadLogin.hasAccess()).toBe(false);

    const app = setup();
    expect(app.files.uploadLogin.openLogin()).toBe(true);
    // The window gets the login to read too: one click gives both.
    expect(app.deps.openWindow).toHaveBeenCalledWith(
      `${START_PAGE}?login=onedrive-upload%2Conedrive-files`,
    );

    void startRequestedLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], deps);
    await vi.waitFor(() => {
      expect(deps.navigate).toHaveBeenCalled();
    });
    const url = new URL(String(deps.navigate.mock.calls[0]?.[0]));
    expect(url.searchParams.get("scope")).toBe("Files.ReadWrite.AppFolder offline_access");
  });
});

describe("both logins with one click", () => {
  const LOGIN_RECORD = "pocket-apps-cloud-login";

  it("starts the first login and keeps the next one for later", async () => {
    const { deps } = setup({ address: BOTH_LOGINS });

    void startRequestedLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], deps);
    await vi.waitFor(() => {
      expect(deps.navigate).toHaveBeenCalled();
    });

    const url = new URL(String(deps.navigate.mock.calls[0]?.[0]));
    expect(url.searchParams.get("scope")).toBe("Files.Read offline_access");
    expect(JSON.parse(window.sessionStorage.getItem(LOGIN_RECORD) ?? "")).toMatchObject({
      provider: "onedrive-files",
      next: ["onedrive-upload"],
    });
  });

  it("starts the next login in the same window after the first one, and closes after the last", async () => {
    const first = setup({ address: `${START_PAGE}?code=abc&state=s1`, tokens: null });
    window.sessionStorage.setItem(
      LOGIN_RECORD,
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: BOTH_LOGINS,
        next: ["onedrive-upload"],
      }),
    );

    void finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], first.deps);
    await vi.waitFor(() => {
      expect(first.deps.navigate).toHaveBeenCalled();
    });

    expect(first.store.values.get("onedrive-files-tokens")).toMatchObject({ accessToken: "new" });
    expect(first.deps.closeWindow).not.toHaveBeenCalled();
    const url = new URL(String(first.deps.navigate.mock.calls[0]?.[0]));
    expect(url.searchParams.get("scope")).toBe("Files.ReadWrite.AppFolder offline_access");
    const record = JSON.parse(window.sessionStorage.getItem(LOGIN_RECORD) ?? "") as {
      state: string;
    };
    expect(record).toMatchObject({ provider: "onedrive-upload", next: [] });

    // Microsoft sends the person back with the code of the second login.
    const second = setup({ address: `${START_PAGE}?code=def&state=${record.state}`, tokens: null });
    await finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], second.deps);
    expect(second.store.values.get("onedrive-upload-tokens")).toMatchObject({ accessToken: "new" });
    expect(second.deps.closeWindow).toHaveBeenCalledOnce();
    expect(second.deps.navigate).not.toHaveBeenCalled();
  });

  it("closes the window after a cancelled login, and does not start the next one", async () => {
    const { deps } = setup({ address: `${START_PAGE}?error=access_denied&state=s1`, tokens: null });
    window.sessionStorage.setItem(
      LOGIN_RECORD,
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: BOTH_LOGINS,
        next: ["onedrive-upload"],
      }),
    );

    await expect(
      finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], deps),
    ).rejects.toThrow(/abgebrochen/);

    expect(deps.closeWindow).toHaveBeenCalledOnce();
    expect(deps.navigate).not.toHaveBeenCalled();
  });

  it("closes the window when the next login is a storage or unknown", async () => {
    for (const next of ["onedrive", "x"]) {
      const { deps } = setup({ address: `${START_PAGE}?code=abc&state=s1`, tokens: null });
      window.sessionStorage.setItem(
        LOGIN_RECORD,
        JSON.stringify({
          provider: "onedrive-files",
          verifier: "v1",
          state: "s1",
          returnTo: BOTH_LOGINS,
          next: [next],
        }),
      );

      await finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES, ONEDRIVE_UPLOAD], deps);

      expect(deps.closeWindow).toHaveBeenCalledOnce();
      expect(deps.navigate).not.toHaveBeenCalled();
    }
  });
});

describe("the login for the files in OneDrive", () => {
  it("opens the start page in a new window, and tells when the browser blocks it", () => {
    const { files, deps } = setup();

    expect(files.openLogin()).toBe(true);
    expect(deps.openWindow).toHaveBeenCalledWith(BOTH_LOGINS);

    deps.openWindow.mockReturnValue(false);
    expect(files.openLogin()).toBe(false);
  });

  it("starts the login on the start page of the window, without the list of accounts", async () => {
    const { deps } = setup({ address: LOGIN_PAGE });

    void startRequestedLogin([ONEDRIVE, ONEDRIVE_FILES], deps);
    await vi.waitFor(() => {
      expect(deps.navigate).toHaveBeenCalled();
    });

    const url = new URL(String(deps.navigate.mock.calls[0]?.[0]));
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: "33746798-d776-4907-85da-27d3636bf316",
      redirect_uri: START_PAGE,
      scope: "Files.Read offline_access",
    });
    expect(url.searchParams.has("prompt")).toBe(false);
    const login = JSON.parse(window.sessionStorage.getItem("pocket-apps-cloud-login") ?? "") as {
      provider: string;
      returnTo: string;
    };
    expect(login).toMatchObject({ provider: "onedrive-files", returnTo: LOGIN_PAGE });
  });

  it("starts no login on a normal visit, for a storage, for an unknown name or on the page of an app", async () => {
    for (const address of [
      START_PAGE,
      `${START_PAGE}?login=onedrive`,
      `${START_PAGE}?login=x`,
      // A link to an app must not start a login.
      `${START_PAGE}selbstaendig.html?login=onedrive-files`,
    ]) {
      const { deps } = setup({ address });

      await startRequestedLogin([ONEDRIVE, ONEDRIVE_FILES], deps);

      expect(deps.navigate).not.toHaveBeenCalled();
    }
  });

  it("ends the login in the window: it keeps the tokens and the storage, and closes the window", async () => {
    const { deps, store } = setup({ address: `${START_PAGE}?code=abc&state=s1`, tokens: null });
    store.values.set("data-folder", "dropbox");
    store.values.set("onedrive-tokens", VALID_TOKENS);
    window.sessionStorage.setItem(
      "pocket-apps-cloud-login",
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: LOGIN_PAGE,
      }),
    );

    await finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES], deps);

    expect(store.values.get("onedrive-files-tokens")).toMatchObject({ accessToken: "new" });
    expect(store.values.get("data-folder")).toBe("dropbox");
    expect(store.values.get("onedrive-tokens")).toEqual(VALID_TOKENS);
    expect(deps.closeWindow).toHaveBeenCalledOnce();
    expect(deps.navigate).not.toHaveBeenCalled();
    // The address has no code and no request for a login: the page does not start one again.
    await startRequestedLogin([ONEDRIVE, ONEDRIVE_FILES], deps);
    expect(deps.navigate).not.toHaveBeenCalled();
  });

  it("closes the window after a login that the person cancelled", async () => {
    const { deps, store } = setup({
      address: `${START_PAGE}?error=access_denied&state=s1`,
      tokens: null,
    });
    window.sessionStorage.setItem(
      "pocket-apps-cloud-login",
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: LOGIN_PAGE,
      }),
    );

    await expect(finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES], deps)).rejects.toThrow(
      "Du hast die Anmeldung bei OneDrive abgebrochen.",
    );

    expect(deps.closeWindow).toHaveBeenCalledOnce();
    expect(store.values.get("onedrive-files-tokens")).toBeNull();
  });

  it("never goes to another page after a login for the files", async () => {
    const { deps } = setup({ address: `${START_PAGE}?code=abc&state=s1`, tokens: null });
    window.sessionStorage.setItem(
      "pocket-apps-cloud-login",
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: `${APP_PAGE}?login=onedrive-files`,
      }),
    );

    await finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES], deps);

    expect(deps.navigate).not.toHaveBeenCalled();
    expect(deps.closeWindow).toHaveBeenCalledOnce();
  });

  it("keeps the login for the files when the person picks a storage", async () => {
    const { deps, store } = setup({ address: `${START_PAGE}?code=abc&state=s1` });
    window.sessionStorage.setItem(
      "pocket-apps-cloud-login",
      JSON.stringify({ provider: "onedrive", verifier: "v1", state: "s1", returnTo: START_PAGE }),
    );

    await finishCloudLogin([ONEDRIVE, ONEDRIVE_FILES], deps);

    expect(store.values.get("data-folder")).toBe("onedrive");
    expect(store.values.get("onedrive-files-tokens")).toEqual(VALID_TOKENS);
    expect(deps.closeWindow).not.toHaveBeenCalled();
  });
});

describe("the OneDrive of the browser", () => {
  it("is one object for all dialogs", () => {
    expect(browserOneDriveFiles()).toBe(browserOneDriveFiles());
  });
});

describe("the default window functions", () => {
  it("open a small window and close the own window", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(window);
    const close = vi.spyOn(window, "close").mockImplementation(() => undefined);
    window.history.replaceState(null, "", "/selbstaendig.html#c1");
    const session = createCloudSession(ONEDRIVE_FILES, { store: memoryStore() });

    expect(session.openLogin()).toBe(true);
    expect(open).toHaveBeenCalledWith(
      `${window.location.origin}/?login=onedrive-files`,
      "_blank",
      "popup,width=520,height=680",
    );
    open.mockReturnValue(null);
    expect(session.openLogin()).toBe(false);

    expect(close).not.toHaveBeenCalled();
  });

  it("close the window of the browser after a login in a window", async () => {
    const close = vi.spyOn(window, "close").mockImplementation(() => undefined);
    window.history.replaceState(null, "", "/?error=access_denied&state=s1");
    window.sessionStorage.setItem(
      "pocket-apps-cloud-login",
      JSON.stringify({
        provider: "onedrive-files",
        verifier: "v1",
        state: "s1",
        returnTo: window.location.href,
      }),
    );

    await expect(finishCloudLogin([ONEDRIVE_FILES], { store: memoryStore() })).rejects.toThrow(
      /abgebrochen/,
    );

    expect(close).toHaveBeenCalledOnce();
  });
});
