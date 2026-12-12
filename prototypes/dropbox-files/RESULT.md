# Prototype result: documents in Dropbox (2026-12-12)

Question: can `selbstaendig` pick, upload and check documents in Dropbox, with a private link that survives a move?

Dropbox app "Full Dropbox", app key `3yplch9dxuemq55`, scopes `files.metadata.read` and `files.content.write`.
Redirect URIs: the GitHub Pages start page, `http://localhost:4173/pocket-apps/`, `http://localhost:4174/pocket-apps/`.

- PKCE login with `token_access_type=offline` works. The refresh token has no end.
- The account of the user is `basic`, no team: `path_display` is the path on dropbox.com.
- The file ID (`id:…`) stays the same after a move and a rename (API and Finder) and after a change of the content.
  `files/get_metadata` with the ID gives the current path, about 10 s after a change in the Finder.
- A deleted file: `get_metadata` answers 409 `path/not_found`.
- Upload: the header `Dropbox-API-Arg` must be ASCII. Escape other characters as `\uXXXX`. Umlauts then work.
- Dropbox has no private web link with the file ID. The private links have the path:
  - A: `https://www.dropbox.com/home/<folder>?preview=<name>` (chosen: shows the file in its folder, arrows to the other files)
  - B: `https://www.dropbox.com/preview/<path>`
  Both work, also with umlauts (encodeURIComponent per path part).
- Verdict: keep the file ID. At a click, find the current path with the ID and open link A.
