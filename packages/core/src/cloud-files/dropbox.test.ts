import { describe, expect, it, vi } from "vitest";
import type { CloudDeps } from "../data-file/cloud-login.ts";
import type { KeyValueStore } from "../data-file/settings-store.ts";
import { createDropboxFiles, dropboxLink } from "./dropbox.ts";

const API = "https://api.dropboxapi.com/2/files";
const UPLOAD = "https://content.dropboxapi.com/2/files/upload";
const ID = "id:oWkvI3wMza0AAAAAAAAACw";
const VALID_TOKENS = { accessToken: "access", refreshToken: "refresh", expiresAt: 9_999_999 };

type Answer = { status?: number; body: unknown };

/** The files with a fake Dropbox: it gives the answers one after the other. */
function setup(answers: Answer[] = [], tokens: unknown = VALID_TOKENS) {
  const values = new Map<string, unknown>([["dropbox-files-tokens", tokens]]);
  const store: KeyValueStore = {
    get: (key) => Promise.resolve(values.get(key)),
    set: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
  };
  const requests: { url: string; init: RequestInit }[] = [];
  const answer = (url: string, init: RequestInit) => {
    requests.push({ url, init });
    const next = answers[requests.length - 1];
    if (next === undefined) throw new Error(`No answer for ${url}`);
    const text = typeof next.body === "string" ? next.body : JSON.stringify(next.body);
    return Promise.resolve(new Response(text, { status: next.status ?? 200 }));
  };
  const openWindow = vi.fn(() => true);
  const deps: Partial<CloudDeps> = {
    store,
    fetch: (input, init = {}) => answer(input as string, init),
    sendWithProgress: (url, init, onProgress) => {
      onProgress(1);
      return answer(url, init);
    },
    now: () => 0,
    address: () => "https://example.org/pocket-apps/selbstaendig.html#c1",
    openWindow,
  };
  /** The JSON body of the request `index`. */
  const sent = (index: number): unknown => JSON.parse(requests[index]?.init.body as string);
  return { files: createDropboxFiles(deps), requests, sent, openWindow };
}

function entry(path: string, more: Record<string, unknown> = {}) {
  return {
    ".tag": "file",
    id: `id:${path}`,
    name: path.slice(path.lastIndexOf("/") + 1),
    path_display: path,
    ...more,
  };
}

describe("dropboxLink", () => {
  it("opens a file over its folder, and a folder, with each part of the path encoded", () => {
    expect(dropboxLink("/Kunden & Co/Prüfung #1.pdf", "file")).toBe(
      "https://www.dropbox.com/home/Kunden%20%26%20Co?preview=Pr%C3%BCfung%20%231.pdf",
    );
    expect(dropboxLink("/Brief.pdf", "file")).toBe(
      "https://www.dropbox.com/home?preview=Brief.pdf",
    );
    expect(dropboxLink("/Kunden/Alt", "folder")).toBe("https://www.dropbox.com/home/Kunden/Alt");
  });
});

describe("the login", () => {
  it("is one login to read and to upload, in a window of its own", async () => {
    const { files, openWindow } = setup();

    expect(await files.hasAccess()).toBe(true);
    expect(await files.uploadLogin.hasAccess()).toBe(true);
    expect(await setup([], null).files.hasAccess()).toBe(false);
    expect(files.openLogin()).toBe(true);
    expect(openWindow).toHaveBeenCalledWith("https://example.org/pocket-apps/?login=dropbox-files");
  });
});

describe("the folders", () => {
  it("lists the top folder from all pages, the folders first, without other entries", async () => {
    const { files, requests, sent } = setup([
      {
        body: {
          entries: [entry("/b.pdf"), entry("/Steuer", { ".tag": "folder" })],
          cursor: "c1",
          has_more: true,
        },
      },
      {
        body: {
          entries: [entry("/a.pdf"), { ".tag": "deleted", name: "weg.pdf" }],
          cursor: "c2",
          has_more: false,
        },
      },
    ]);

    expect(await files.list(null)).toEqual([
      {
        id: "id:/Steuer",
        name: "Steuer",
        kind: "folder",
        link: "https://www.dropbox.com/home/Steuer",
        folder: "/",
      },
      expect.objectContaining({ name: "a.pdf", kind: "file" }),
      expect.objectContaining({ name: "b.pdf", folder: "/" }),
    ]);
    expect(requests.map((request) => request.url)).toEqual([
      `${API}/list_folder`,
      `${API}/list_folder/continue`,
    ]);
    expect(sent(0)).toEqual({ path: "", limit: 1000 });
    expect(sent(1)).toEqual({ cursor: "c1" });
  });

  it("opens a folder by its ID, and stops after five pages", async () => {
    const page = { body: { entries: [], cursor: "c", has_more: true } };
    const { files, requests, sent } = setup(Array.from({ length: 9 }, () => page));

    expect(await files.list("id:abc")).toEqual([]);
    expect(sent(0)).toMatchObject({ path: "id:abc" });
    expect(requests).toHaveLength(5);
  });

  it("searches the names in all folders", async () => {
    const { files, requests, sent } = setup([
      { body: { matches: [{ metadata: { metadata: entry("/Steuer/2024/Bescheid.pdf") } }] } },
    ]);

    expect(await files.search("bescheid")).toEqual([
      expect.objectContaining({ name: "Bescheid.pdf", folder: "/Steuer/2024" }),
    ]);
    expect(requests[0]?.url).toBe(`${API}/search_v2`);
    expect(sent(0)).toMatchObject({ query: "bescheid", options: { filename_only: true } });
  });

  it("gives German errors for a failure and an answer of an unexpected shape", async () => {
    await expect(setup([{ status: 503, body: {} }]).files.list(null)).rejects.toThrow(
      "Dropbox hat mit dem Fehler 503 geantwortet.",
    );
    await expect(setup([{ body: "<html>" }]).files.search("a")).rejects.toThrow(
      "Dropbox hat eine unerwartete Antwort geschickt.",
    );
  });
});

describe("one file by its ID", () => {
  it("gives the place of today", async () => {
    const { files, requests, sent } = setup([{ body: entry("/Archiv/Neu.pdf", { id: ID }) }]);

    expect(await files.find(ID)).toEqual({
      id: ID,
      name: "Neu.pdf",
      kind: "file",
      link: "https://www.dropbox.com/home/Archiv?preview=Neu.pdf",
      folder: "/Archiv",
    });
    expect(requests[0]?.url).toBe(`${API}/get_metadata`);
    expect(sent(0)).toEqual({ path: ID });
  });

  it("gives null for a file that is gone", async () => {
    const gone = { status: 409, body: { error_summary: "path/not_found/.." } };
    expect(await setup([gone]).files.find(ID)).toBeNull();
  });

  it("gives German errors for another failure and an answer of an unexpected shape", async () => {
    for (const body of [{ error_summary: "path/restricted_content/" }, "<html>"]) {
      await expect(setup([{ status: 409, body }]).files.find(ID)).rejects.toThrow("Fehler 409");
    }
    await expect(setup([{ body: { id: ID } }]).files.find(ID)).rejects.toThrow(
      "unerwartete Antwort",
    );
  });

  it("finds no ID in a link: an address of Dropbox has only the path", () => {
    expect(setup().files.idOf("https://www.dropbox.com/home?preview=a.pdf")).toBeNull();
  });
});

describe("an upload", () => {
  const FOLDER = "/Apps/Pocket Apps/selbstaendig/Dokumente";

  it("puts the file below the folder of the Pocket Apps, and gives the new file", async () => {
    // The answer to an upload has no tag.
    const { files, requests } = setup([
      { body: { ...entry(`${FOLDER}/Prüfung 3_2026 (1).pdf`), ".tag": undefined } },
    ]);
    const file = new File(["%PDF"], "Prüfung 3/2026.pdf");
    const onProgress = vi.fn();

    const item = await files.upload(file, "selbstaendig/Dokumente/", { onProgress });

    expect(item).toMatchObject({ name: "Prüfung 3_2026 (1).pdf", kind: "file", folder: FOLDER });
    expect(onProgress).toHaveBeenCalledWith(1);
    expect(requests[0]?.url).toBe(UPLOAD);
    expect(requests[0]?.init.body).toBe(file);
    // A header takes only ASCII.
    expect(new Headers(requests[0]?.init.headers).get("Dropbox-API-Arg")).toBe(
      `{"path":"${FOLDER}/Pr\\u00fcfung 3_2026.pdf","mode":"add","autorename":true}`,
    );
  });

  it("gives German errors for a large file, a failure and an unexpected answer", async () => {
    const large = new File(["x"], "Film.mp4");
    Object.defineProperty(large, "size", { value: 151 * 1024 * 1024 });
    await expect(setup().files.upload(large, "a")).rejects.toThrow("größer als 150 MB");

    const file = new File(["x"], "a.pdf");
    await expect(
      setup([{ status: 507, body: {} }]).files.upload(file, "a", {
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow("Fehler 507");
    await expect(setup([{ body: {} }]).files.upload(file, "a")).rejects.toThrow(
      "unerwartete Antwort",
    );
  });
});
