import type { AskAi } from "@pocket-apps/core/ai";
import { DropHint, useFileDrop } from "@pocket-apps/core/receipt-file";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { useState, type ReactNode } from "react";
import { draftOfPurchase, draftSchema, emptyDraft, type Draft } from "./draft.ts";
import { OverviewPage } from "./overview-page.tsx";
import { editPage, NEW_PAGE, pageOf } from "./pages.ts";
import { PurchaseDetail } from "./purchase-detail.tsx";
import { PurchaseFormPage } from "./purchase-form-page.tsx";
import { startYear, yearOf, type Period } from "./purchases.ts";
import { useDataFile, type Purchase } from "./schema.ts";

/** Today as "YYYY-MM-DD", in the time zone of the device. */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${String(now.getFullYear())}-${month}-${day}`;
}

/** The main page and the sub-pages. Use it only inside `DataFileProvider`. */
export function PurchasesView({ ask }: { ask: AskAi | undefined }) {
  const { data } = useDataFile();
  const subPage = useSubPage();
  // The period of the main page. It stays while a sub-page shows.
  const [period, setPeriod] = useState<Period>(() => ({
    year: startYear(data, new Date().getFullYear()),
    month: null,
    store: null,
  }));
  // A file that the user dropped or pasted outside of a form: the form of a new purchase takes it.
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const page = pageOf(subPage.page);
  const opened =
    page.kind === "edit" || page.kind === "purchase"
      ? (data.purchases.find((item) => item.id === page.purchaseId) ?? null)
      : null;
  const showsForm = page.kind === "new" || (page.kind === "edit" && opened !== null);
  // The form takes a dropped file itself. On each other page, it opens a new purchase.
  const dragging = useFileDrop(
    showsForm
      ? null
      : (file) => {
          setDroppedFile(file);
          subPage.open(NEW_PAGE, { ...emptyDraft(today()), fileName: file.name });
        },
  );

  /** The form of the sub-page: from the browser history, or else `fallback`. */
  function draftOr(fallback: Draft): Draft {
    return draftSchema.safeParse(subPage.data).data ?? fallback;
  }

  /** Shows a saved purchase. Its year shows when the user goes back. */
  function showSaved(purchase: Purchase) {
    setPeriod({ year: yearOf(purchase), month: null, store: null });
    subPage.open(purchase.id);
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
        <PurchaseFormPage
          key="new"
          purchase={null}
          initialFile={droppedFile}
          onInitialFileRead={() => {
            setDroppedFile(null);
          }}
          draft={draftOr(emptyDraft(today()))}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={showSaved}
          onCancel={subPage.back}
        />
      );
    }
    if (page.kind === "edit" && opened) {
      return (
        <PurchaseFormPage
          key={opened.id}
          purchase={opened}
          initialFile={null}
          onInitialFileRead={() => undefined}
          draft={draftOr(draftOfPurchase(opened))}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={showSaved}
          onCancel={() => {
            subPage.open(opened.id);
          }}
        />
      );
    }
    if (page.kind === "purchase" && opened) {
      return (
        <PurchaseDetail
          purchase={opened}
          onBack={subPage.back}
          onEdit={() => {
            subPage.open(editPage(opened.id), draftOfPurchase(opened));
          }}
          onDeleted={subPage.back}
        />
      );
    }
    return (
      <OverviewPage
        period={period}
        ask={ask}
        onPeriod={setPeriod}
        onAdd={() => {
          setDroppedFile(null);
          subPage.open(NEW_PAGE, emptyDraft(today()));
        }}
        onOpen={subPage.open}
      />
    );
  }
}
