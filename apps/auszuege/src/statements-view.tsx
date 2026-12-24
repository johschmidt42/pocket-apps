import type { AskAi } from "@pocket-apps/core/ai";
import { DropHint, useFileDrop } from "@pocket-apps/core/receipt-file";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { useState, type ReactNode } from "react";
import { AccountPage } from "./account-page.tsx";
import { draftOfStatement, draftSchema, emptyDraft, type Draft } from "./draft.ts";
import { HomePage } from "./home-page.tsx";
import { itemPage, NEW_PAGE, pageOf } from "./pages.ts";
import { useDataFile, type Account } from "./schema.ts";
import { StatementFormPage } from "./statement-form-page.tsx";
import { StatementPage } from "./statement-page.tsx";

/** The main page and the sub-pages. Use it only inside `DataFileProvider`. */
export function StatementsView({ ask }: { ask: AskAi | undefined }) {
  const { data } = useDataFile();
  const subPage = useSubPage();
  // A file that the user dropped or pasted outside of a form: the form of a new statement takes it.
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const page = pageOf(subPage.page);
  const statement =
    page.kind === "statement" || page.kind === "edit"
      ? data.statements.find(({ id }) => id === page.id)
      : undefined;
  const accountId = page.kind === "account" ? page.id : statement?.accountId;
  const account = data.accounts.find(({ id }) => id === accountId);
  const showsForm = page.kind === "new" || (page.kind === "edit" && account !== undefined);
  const dragging = useFileDrop(
    showsForm
      ? null
      : (file) => {
          setDroppedFile(file);
          subPage.open(NEW_PAGE, { ...emptyDraft(account), fileName: file.name });
        },
  );

  function add(from: Account | null) {
    setDroppedFile(null);
    subPage.open(NEW_PAGE, emptyDraft(from));
  }

  /** The form of the sub-page: from the browser history, or else `fallback`. */
  function draftOr(fallback: () => Draft): Draft {
    return draftSchema.safeParse(subPage.data).data ?? fallback();
  }

  return (
    <>
      <DropHint show={dragging} />
      {content()}
    </>
  );

  /** The page of the hash. */
  function content(): ReactNode {
    if (page.kind === "new") {
      return (
        <StatementFormPage
          key="new"
          saved={null}
          initialFile={droppedFile}
          onInitialFileRead={() => {
            setDroppedFile(null);
          }}
          draft={draftOr(emptyDraft)}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={(saved) => {
            subPage.open(itemPage("statement", saved.id));
          }}
          onCancel={() => {
            const { returnTo } = draftOr(emptyDraft);
            const from = data.accounts.find(({ id }) => id === returnTo);
            if (from) subPage.open(itemPage("account", from.id));
            else subPage.back();
          }}
        />
      );
    }
    if (page.kind === "edit" && statement && account) {
      return (
        <StatementFormPage
          key={statement.id}
          saved={statement}
          initialFile={null}
          onInitialFileRead={() => undefined}
          draft={draftOr(() => draftOfStatement(statement, account))}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={(saved) => {
            subPage.open(itemPage("statement", saved.id));
          }}
          onCancel={() => {
            subPage.open(itemPage("statement", statement.id));
          }}
        />
      );
    }
    if (page.kind === "statement" && statement && account) {
      return (
        <StatementPage
          key={statement.id}
          statement={statement}
          account={account}
          onBack={() => {
            subPage.open(itemPage("account", account.id));
          }}
          onEdit={() => {
            subPage.open(itemPage("edit", statement.id), draftOfStatement(statement, account));
          }}
          onDeleted={(accountLeft) => {
            if (accountLeft) subPage.open(itemPage("account", account.id));
            else subPage.back();
          }}
        />
      );
    }
    if (page.kind === "account" && account) {
      return (
        <AccountPage
          key={account.id}
          account={account}
          onBack={subPage.back}
          onAdd={() => {
            add(account);
          }}
          onOpen={(id) => {
            subPage.open(itemPage("statement", id));
          }}
        />
      );
    }
    return (
      <HomePage
        onAdd={() => {
          add(null);
        }}
        onOpen={(id) => {
          subPage.open(itemPage("account", id));
        }}
      />
    );
  }
}
