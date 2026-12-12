// PROTOTYPE, throwaway: serves index.html at http://localhost:4174/pocket-apps/
// (a redirect URI of the Dropbox app "Pocket Apps Dateien"). Run: node prototypes/dropbox-files/serve.mjs
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const port = 4174;
const page = new URL("./index.html", import.meta.url);

createServer(async (request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  if (path !== "/pocket-apps/") {
    response.writeHead(302, { location: "/pocket-apps/" }).end();
    return;
  }
  response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  response.end(await readFile(page));
}).listen(port, () => console.log(`http://localhost:${port}/pocket-apps/`));
