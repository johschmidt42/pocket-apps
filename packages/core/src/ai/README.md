# AI for the apps

`@pocket-apps/core/ai` lets an app send a request to Claude or OpenAI and get a checked answer. Read this file before you write or change an AI feature. The rules are in "AI features" in `AGENTS.md`: the `package.json` fields, the notices and the rules for the answer schema. The reasons are in "AI settings for all apps" and "Own AI interface on the official SDKs" in `docs/decisions.md`.

All names in this file come from `@pocket-apps/core/ai`. A full example with a chat and a photo is `apps/trainingsbuch/src/ai-entry-dialog.tsx`. The AI can also read PDF files (see "PDF files").

## Setup by the user

The user sets up the AI once, in the launcher ("KI einrichten") or in an AI app: the provider (Claude or OpenAI), the API key and the model for this provider. "Verbindung prüfen" asks the provider for its list of models. This shows if the key works and fills the model choice. All apps use this setup.

- The provider and the model of each provider are in `ai/ai.json` in the data folder. They sync with the folder.
- The API key stays in the browser (IndexedDB). The user types it once per browser and per web address.

## `useAi()`

Call `useAi()` only inside `DataFileProvider`. Its `state` has one of these statuses:

- `loading`: the app reads the AI settings. Show nothing or a short German text such as "Lädt …".
- `not-set-up`: the user set up no AI, or this browser has no key. Show `<AiSetupNotice feature="liest deine Notizen" onClose={reload} />`. `feature` is the German verb phrase after "Die KI …": the notice shows "Die KI liest deine Notizen. Dafür brauchst du einen eigenen API-Key …" and the button "KI einrichten". `onClose` runs when the dialog closes. `reload` then reads the settings again.
- `error`: the app cannot read the AI settings, for example because `ai/ai.json` is broken. Show `state.message`.
- `ready`: `state.ask(request)` sends a request. `state.provider` and `state.model` are the choice of the user.

The user changes the key, the provider or the model with the button "KI einrichten" in the header. An installed app has no link to the launcher, so each AI app needs this button. Give it to the store in `schema.ts`:

```ts
export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
```

The button opens the same `AiSettingsDialog` as the launcher. After a save, `useAi()` gives the new setup at once, also on a page that is open.

The button shows the state of the AI:

- The icon is violet (`text-ai`, the theme variable `--ai`) when the AI is ready. The tooltip shows the provider and the model.
- A red dot shows when the key has 14 days or fewer left (`KEY_WARNING_DAYS`), or is past its last day. The user types the last day in the dialog, in the optional field "Key gültig bis". The day stays in the browser with the key (IndexedDB), not in `ai/ai.json`: each browser has its own key.
- Past its last day, the key stays ready: the day is only a reminder. If the provider does not accept the key, the request shows the error.

`useAiReadiness()` gives this state: `loading`, `error`, `none`, or `ready` with `daysLeft`. `aiReadiness(setup)` is the pure part, and `keyEndText()` writes the warning.

### The button that starts a feature

Use `AiButton` instead of `Button` for each button that starts an AI feature, for example "Frag die KI" or "Mit KI eintragen". It takes the props of `Button`. While the AI is not set up (no key, or a broken settings file), it is gray (`opacity-50`) and has the tooltip "Richte zuerst die KI ein.". It still works: the dialog of the feature then shows the setup notice with the button "KI einrichten". While the app reads the settings, the button looks as usual. A button that shows only when the AI is ready (as "Mit KI lesen" in `belege`) can stay a `Button`.

`AiGate` is the header and the content of the dialog of an AI feature. Put it inside `DialogContent`, in place of `DialogHeader`:

```tsx
<AiGate
  ask={ask}
  title="Rezept mit KI lesen"
  description="Füg den Text eines Rezepts ein, oder wähle Fotos davon."
  feature="liest Rezepte aus Text oder Fotos"
>
  {(ai) => …}
</AiGate>
```

The title is always there. For the first three statuses, the gate shows a spinner with "Lädt die KI-Einstellungen …", the setup notice or the error. It shows the description and renders its child function only when the AI is ready, with `ai.ask`, `ai.provider` and `ai.model`. The description tells the user what to do in the content, so the gate shows it only together with the content. See `apps/rezepte/src/ai-recipe-dialog.tsx`.

The app reads the AI settings once per page and data folder. Then a dialog that opens again is ready at once. `reload()` and a reload of the page read them again. `AiSettingsDialog` always reads them again (`useAiSettings("fresh")`): else "Speichern" can write old values over a change from another device.

Call `useAi()` in the component. Call `state.ask()` in an event handler, for example when the user sends a message. For "Abbrechen", keep an `AbortController` per request, pass its `signal` and call `controller.abort()`.

```tsx
const { state, reload } = useAi(ask); // ask: the optional fake of the tests

// In the event handler:
if (state.status !== "ready") return; // the component shows the notice for the other statuses
const controller = new AbortController(); // keep it, so that "Abbrechen" can call abort()
const result = await state.ask({
  instructions: "…", // the task and the rules for the AI
  messages: [{ role: "user", text: notes, images: [image] }], // images, pdfs: optional, see below
  schema: resultSchema, // a zod schema: the shape of the answer
  signal: controller.signal, // optional: cancels the request
});
if (result.kind === "ok")
  use(result.data); // result.data has the type of the schema
else if (result.kind !== "canceled") show(aiMessage(result)); // a German message
```

## Results

`ask()` never throws. It returns `{ kind: "ok", data, reply, usage }` or a failure:

- `invalid-key`, `no-permission`, `no-credit`, `rate-limit`, `overloaded`, `offline`
- `canceled`: the signal aborted the request. The user started the cancel, so the app shows no message for it.
- `refused`: the AI declined the request.
- `bad-answer`: the answer is not JSON or does not match the schema.
- `error`, with `message`.

`aiMessage(result)` gives the German message for each failure.

## One request from a text, photos and a PDF file

Use `AiReadForm` when the AI reads something once, without a chat. For example, it reads a recipe or a workout, and the answer fills a form. The user checks the form and saves. `AiReadForm` shows the text field, the buttons "Foto aufnehmen" and "Foto wählen", the list of photos, the `AiDataNotice`, and a spinner with "Abbrechen" while the request runs. Put it inside `AiGate`.

```tsx
<AiReadForm
  provider={ai.provider}
  textLabel="Text des Rezepts"
  placeholder="z. B. aus einer Webseite kopiert"
  photoText="Hier sind Fotos des Rezepts." // the text of a message with only photos
  maxPhotos={3}
  pdfText="Hier ist ein PDF mit dem Rezept." // optional: the form also takes one PDF file
  data="dein Text, deine Fotos und dein PDF" // for AiDataNotice
  readingText="Die KI liest das Rezept …"
  submitLabel="Rezept lesen"
  read={async (message, signal) => {
    const result = await ai.ask({ instructions, messages: [message], schema, signal });
    if (result.kind === "canceled") return null;
    if (result.kind !== "ok") return aiMessage(result);
    onRead(result.data, result.usage); // for example: close the dialog and fill the form
    return null;
  }}
/>
```

`read` returns a German error message, or `null`. After an error, the form shows the message and keeps the text and the files. Show the cost of the request with `AiUsageSummary` above the filled form. See `apps/rezepte/src/ai-recipe-dialog.tsx` and `apps/trainingsbuch/src/ai-workout-reader.tsx`.

## A chat about one thing

Use `AiChatDialog` when the user asks the AI questions about one thing, for example a recipe or a workout ("Frag die KI"). It holds the dialog, the setup of the AI (`AiGate`), the chat, the suggestions, the spinner with "Abbrechen", the `AiDataNotice` and the cost. The chat is not saved. A new chat starts each time the dialog opens.

```tsx
<AiChatDialog
  open={open}
  onClose={close}
  ask={ask} // the optional fake of the tests
  title="Frag die KI"
  description={`${recipe.title}: Frag nach Ersatz für eine Zutat …`}
  feature="beantwortet deine Fragen zum Rezept"
  instructions={RECIPE_ROLE} // who the AI is and the rules of the topic, in English
  context={recipeContext(recipe)} // the facts, at the start of the first message
  suggestions={["Womit kann ich eine Zutat ersetzen?"]}
  placeholder="z. B. Geht das auch ohne Sahne?"
  data={`deine Fragen und das Rezept „${recipe.title}“`}
  page={null} // optional: a page that Claude can read, see "Web pages"
/>
```

- The chat adds the rules for each answer to `instructions`: German, short, plain text, the next questions.
- The answer has the shape `aiChatAnswerSchema`: `answer`, `followUps` (the chat shows at most three) and `pageNotes`.
- With `page` and Claude, the chat puts the address into the first message, sends `readPages` and names the page in the notice. With OpenAI, it ignores the page.
- Keep the props after "close" (for example the recipe): then the content stays while the dialog fades out.
- `AiChatTurns` shows the messages of a chat. Use it also for a chat of your own, for example with photos (see `apps/trainingsbuch/src/chat-turns.tsx`).

See `apps/rezepte/src/recipe-chat-dialog.tsx` and `apps/trainingsbuch/src/workout-chat-dialog.tsx`.

## Conversations

For a conversation (for example a question of the AI back to the user), keep the messages in React state, with the type `AiMessage[]`. Do not keep them in the data file. A message of the user has `text`, optional `images` and optional `pdfs`. A message of the AI has only `text`. The first message is a message of the user.

1. Send the first message.
2. After an answer, add `result.reply` and then the next message of the user.
3. Send all messages again. Keep `instructions` and `schema` the same in all rounds.

`result.reply` is the answer as a message of the AI: its `text` is the JSON text of the answer. Do not write messages of the AI yourself. To show the chat, use `result.data` of each round, not the JSON text.

If a round fails (for example `bad-answer` or `offline`), the messages stay as they were: the failed answer is not in them. Show `aiMessage(result)`, and let the user send the message again.

### Cost of each round

The model reads the full conversation in each round. Thus each round costs more than the round before. An image or a PDF file stays in its message, so it goes to the provider again in each round.

The provider keeps the start of the conversation in its cache for 5 minutes, if it has enough tokens (Claude Opus 5.5: 512, OpenAI: 1,024). An image has about 300 to 2,500 tokens. In the next round, the cached part costs only a part of the price. Put an image or a PDF file only into the message where the user added it, so that the start stays the same.

## Web pages

Only Claude can read a web page, with its tool `web_fetch`. Give `readPages` with the domains that the AI may read:

```ts
await ai.ask({
  instructions,
  messages,
  schema,
  signal,
  readPages: { domains: ["www.crossfit.com"] },
});
```

- Claude reads only an address that is in a message of the user. Put the address into the text of the message, not only into `instructions`.
- Claude reads at most 2 pages per request, with at most about 10,000 tokens each. The page costs only tokens, no extra fee. Tell the AI in `instructions` when it should read the page, so that it does not read it for each question.
- `result.pagesRead` has the addresses of the pages that Claude read. It is often empty. Show the user when the AI read a page.
- A page that Claude cannot read (for example a block of the website) is no failure: Claude answers without it.
- The page is not in `result.reply`. In the next round, Claude reads it again if it needs it. To keep facts of the page, give the answer schema a field for them (see `pageNotes` in `apps/trainingsbuch/src/workout-chat.ts`).
- OpenAI ignores `readPages`. Tell the AI in `instructions` that it cannot read pages, and do not name the page in `AiDataNotice`.
- The browser does not read the page: the Content Security Policy needs no change.

## Images

Call `await imageForAi(file)`. Use `accept="image/*"` on the `FileButton`.

- If the image has more than 1568 pixels (`MAX_IMAGE_EDGE`) on its long edge, or is not JPEG, PNG, GIF or WebP, or is larger than 3.75 MiB, the browser makes a smaller JPEG copy first. Claude makes larger images smaller itself, so more pixels only cost upload time. A camera photo (often 3 to 6 MB) becomes much smaller.
- The limit of 3.75 MiB comes from Claude: it accepts 5 MiB of base64 text, and base64 makes the image 4/3 as large.

It returns:

- `{ kind: "ok", image }`: put `image` into `images` of the message of the user.
- `{ kind: "wrong-type" }` or `{ kind: "too-large" }`: `imageMessage(check)` gives the German message. This happens only for a file that is not an image, or for an image that the browser cannot read.

## PDF files

Call `await pdfForAi(file)`. Use `accept="application/pdf"` on the `FileButton`, or `accept="image/*,application/pdf"` for a photo or a PDF file. Then check `file.type`: call `imageForAi()` for an image and `pdfForAi()` for a PDF file.

- The file must have the type `application/pdf` and at most 10 MiB (`MAX_PDF_BYTES`). An invoice has a few hundred KB.
- Claude accepts up to 32 MB in one request, and base64 makes each file 4/3 as large. The check is for one file only. Thus send one PDF file per request, or a few small ones. A PDF file in a chat goes to the provider again in each round.
- The provider reads the text and an image of each page. On Claude, one page has about 1,500 to 3,000 tokens. Thus a PDF file with many pages costs much more than a photo. Claude reads up to 600 pages. Models with a context of 200,000 tokens read up to 100 pages.
- The name of the file stays on the device. OpenAI needs a file name, so the request gives the names `document-1.pdf`, `document-2.pdf` and so on.

It returns:

- `{ kind: "ok", pdf }`: put `pdf` into `pdfs` of the message of the user. The provider gets the PDF files before the images and the text.
- `{ kind: "wrong-type" }` or `{ kind: "too-large" }`: `pdfMessage(check)` gives the German message.

`AiReadForm` takes one PDF file if the app gives `pdfText`. The text goes to the AI when the user types no text. Without `pdfText`, the form takes only photos.

## Notices and cost

- `<AiDataNotice provider={state.provider} data="deine Notizen" />` goes next to the button that starts the request. `data` is a German noun phrase. The notice shows "Diese Daten gehen an Claude (Anthropic): deine Notizen. Sonst nichts."
- `<AiUsageSummary usage={result.usage} label="Diese Anfrage" />` shows the cost and the tokens after a request. `label` is the text before the badges. The badges show:
  - the cost, for example "ca. 1,8 US-Cent". The prices are in US dollars. The cost is known only for Claude models. For OpenAI, the summary shows only the tokens.
  - the tokens, for example "2.500 Token": all input, also the part from the cache, plus the output.
  - the part from the cache, for example "1.800 aus dem Cache", only if there is one.
- In a chat, show one summary for all rounds, with `label="Bisher"`. `result.usage` is the usage of one round. Keep the sum in state with the type `AiUsage | null`. Add the rounds up with `addUsage(total, result.usage)`, and start with `null`. If one round has no known price, the sum has no price either. A failed or canceled round gives no usage, but the provider can still charge it. Thus the sum can be a little too low.
- `formatUsage(usage)` gives a text without badges, for example "2.500 Token · ca. 1,8 US-Cent".

## Tests of an app

Give `App` the optional prop `ask` (type `AskAi`) and pass it to `useAi(ask)`. With a fake, `useAi()` is `ready` at once, with `provider: "anthropic"` and `model: "claude-test"` (`TEST_AI`). Then the unit tests need no key and no network. The fake gets the request, so a test can check the messages.

`AskAi` is generic, so a fake with fixed data needs a type assertion (allowed in tests):

```ts
const ask = vi.fn(() =>
  Promise.resolve({
    kind: "ok",
    data: { results: [] },
    reply: { role: "assistant", text: "{}" },
    usage: { inputTokens: 1, cachedTokens: 0, outputTokens: 1, costUsd: null },
  }),
) as unknown as AskAi;
```

For a conversation, give one answer per round: `vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second)`.

## Tests of this module

- Replace the browser APIs: `vi.stubGlobal("indexedDB", new IDBFactory())` (from `fake-indexeddb`) and `vi.stubGlobal("fetch", ...)`.
- A fake `fetch` must return a new `Response` for each call, because the SDKs retry some errors. See `ask.test.ts`.
- In browser tests, answer the provider requests with `page.route()`, because the tests have no internet. See `e2e/launcher.spec.ts`.
