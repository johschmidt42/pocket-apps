import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { xhrSend } from "./xhr-send.ts";

/** A fake `XMLHttpRequest`: the test sends the progress and the answer of the server. */
class FakeXhr {
  static last: FakeXhr | null = null;
  method = "";
  url = "";
  headers: Record<string, string> = {};
  sent: { body: unknown } | null = null;
  status = 0;
  responseText = "";
  readonly upload = new EventTarget();
  private readonly events = new EventTarget();

  constructor() {
    FakeXhr.last = this;
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }

  addEventListener(type: string, listener: EventListener) {
    this.events.addEventListener(type, listener);
  }

  send(body: unknown) {
    this.sent = { body };
  }

  abort() {
    this.events.dispatchEvent(new Event("abort"));
  }

  progress(loaded: number, total: number, lengthComputable = true) {
    this.upload.dispatchEvent(
      Object.assign(new Event("progress"), { loaded, total, lengthComputable }),
    );
  }

  answer(status: number, text: string) {
    this.status = status;
    this.responseText = text;
    this.events.dispatchEvent(new Event("load"));
  }

  fail() {
    this.events.dispatchEvent(new Event("error"));
  }
}

function lastXhr(): FakeXhr {
  if (FakeXhr.last === null) throw new Error("No request was sent.");
  return FakeXhr.last;
}

beforeEach(() => {
  FakeXhr.last = null;
  vi.stubGlobal("XMLHttpRequest", FakeXhr);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("xhrSend", () => {
  it("sends the method, the headers and a file, and tells the progress", async () => {
    const onProgress = vi.fn();
    const file = new File(["%PDF"], "a.pdf");
    const sending = xhrSend(
      "https://example.org/upload",
      { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: file },
      onProgress,
    );
    const xhr = lastXhr();

    xhr.progress(25, 100);
    // A size that the browser does not know, or a size of 0, tells nothing.
    xhr.progress(50, 0, false);
    xhr.progress(0, 0);
    xhr.progress(100, 100);
    xhr.answer(201, '{"id":"1"}');
    const response = await sending;

    expect(xhr).toMatchObject({ method: "PUT", url: "https://example.org/upload" });
    expect(xhr.headers).toEqual({ "content-type": "application/pdf" });
    expect(xhr.sent).toEqual({ body: file });
    expect(onProgress.mock.calls).toEqual([[0.25], [1]]);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "1" });
  });

  it("sends a text, a GET without body, and an answer without body", async () => {
    const text = xhrSend("https://example.org/a", { method: "POST", body: "x=1" }, vi.fn());
    expect(lastXhr().sent).toEqual({ body: "x=1" });
    lastXhr().answer(204, "");
    expect((await text).status).toBe(204);

    const get = xhrSend("https://example.org/b", {}, vi.fn());
    expect(lastXhr()).toMatchObject({ method: "GET", sent: { body: null } });
    lastXhr().answer(200, "ok");
    expect(await (await get).text()).toBe("ok");

    // A body of another kind (a stream) goes as no body.
    const stream = xhrSend("https://example.org/c", { body: new ReadableStream() }, vi.fn());
    expect(lastXhr().sent).toEqual({ body: null });
    lastXhr().answer(200, "");
    await stream;
  });

  it("fails like fetch: a TypeError without connection, an AbortError after an abort", async () => {
    const failed = xhrSend("https://example.org/a", {}, vi.fn());
    lastXhr().fail();
    await expect(failed).rejects.toBeInstanceOf(TypeError);

    const controller = new AbortController();
    const aborted = xhrSend("https://example.org/b", { signal: controller.signal }, vi.fn());
    controller.abort();
    await expect(aborted).rejects.toMatchObject({ name: "AbortError" });
  });

  it("sends nothing for a signal that aborted before", async () => {
    const controller = new AbortController();
    controller.abort();

    const sending = xhrSend("https://example.org/a", { signal: controller.signal }, vi.fn());

    await expect(sending).rejects.toMatchObject({ name: "AbortError" });
    expect(lastXhr().sent).toBeNull();
  });
});
