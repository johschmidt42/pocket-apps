/**
 * Sends a request with `XMLHttpRequest`. Unlike `fetch`, it tells how much of the body is sent:
 * `onProgress` gets a number from 0 to 1. The body can be a file or a text. A signal that aborts
 * stops the request: then the promise fails with an `AbortError`, as `fetch` does. A failed
 * connection fails with a `TypeError`, as `fetch` does.
 */
export function xhrSend(
  url: string,
  init: RequestInit,
  onProgress: (fraction: number) => void,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(init.method ?? "GET", url);
    new Headers(init.headers).forEach((value, name) => {
      xhr.setRequestHeader(name, value);
    });
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
    });
    xhr.addEventListener("load", () => {
      // An answer without a body (204) cannot have a body in a `Response`.
      const body = xhr.status === 204 ? null : xhr.responseText;
      resolve(new Response(body, { status: xhr.status }));
    });
    xhr.addEventListener("error", () => {
      reject(new TypeError("The connection failed."));
    });
    xhr.addEventListener("abort", () => {
      reject(new DOMException("The request was aborted.", "AbortError"));
    });
    init.signal?.addEventListener(
      "abort",
      () => {
        xhr.abort();
      },
      { once: true },
    );
    if (init.signal?.aborted === true) {
      xhr.abort();
      return;
    }
    const body = init.body instanceof Blob || typeof init.body === "string" ? init.body : null;
    xhr.send(body);
  });
}
