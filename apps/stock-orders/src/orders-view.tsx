import type { AskAi } from "@pocket-apps/core/ai";
import { DropHint, useFileDrop } from "@pocket-apps/core/receipt-file";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { todayIso } from "@pocket-apps/core/today";
import { useState, type ReactNode } from "react";
import { draftOfOrder, draftSchema, emptyDraft, type Draft } from "./draft.ts";
import { OrderDetail } from "./order-detail.tsx";
import { OrderFormPage } from "./order-form-page.tsx";
import type { Period } from "./orders.ts";
import { OverviewPage } from "./overview-page.tsx";
import { editPage, NEW_PAGE, pageOf } from "./pages.ts";
import { useDataFile, type Order } from "./schema.ts";

const ALL: Period = { year: null, security: null };

/** The main page and the sub-pages. Use it only inside `DataFileProvider`. */
export function OrdersView({ ask }: { ask: AskAi | undefined }) {
  const { data } = useDataFile();
  const subPage = useSubPage();
  // The period of the main page. It stays while a sub-page shows.
  const [period, setPeriod] = useState<Period>(ALL);
  // A file that the user dropped or pasted outside of a form: the form of a new order takes it.
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const page = pageOf(subPage.page);
  const opened =
    page.kind === "edit" || page.kind === "order"
      ? (data.orders.find((order) => order.id === page.orderId) ?? null)
      : null;
  const showsForm = page.kind === "new" || (page.kind === "edit" && opened !== null);
  // The form takes a dropped file itself. On each other page, it opens a new order.
  const dragging = useFileDrop(
    showsForm
      ? null
      : (file) => {
          setDroppedFile(file);
          subPage.open(NEW_PAGE, { ...emptyDraft(todayIso()), fileName: file.name });
        },
  );

  /** The form of the sub-page: from the browser history, or else `fallback`. */
  function draftOr(fallback: Draft): Draft {
    return draftSchema.safeParse(subPage.data).data ?? fallback;
  }

  /** Shows a saved order. All orders show when the user goes back, so that it is one of them. */
  function showSaved(order: Order) {
    setPeriod(ALL);
    subPage.open(order.id);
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
        <OrderFormPage
          key="new"
          order={null}
          initialFile={droppedFile}
          onInitialFileRead={() => {
            setDroppedFile(null);
          }}
          draft={draftOr(emptyDraft(todayIso()))}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={showSaved}
          onCancel={subPage.back}
        />
      );
    }
    if (page.kind === "edit" && opened) {
      return (
        <OrderFormPage
          key={opened.id}
          order={opened}
          initialFile={null}
          onInitialFileRead={() => undefined}
          draft={draftOr(draftOfOrder(opened))}
          ask={ask}
          onDraft={subPage.setData}
          onSaved={showSaved}
          onCancel={() => {
            subPage.open(opened.id);
          }}
        />
      );
    }
    if (page.kind === "order" && opened) {
      return (
        <OrderDetail
          order={opened}
          onBack={subPage.back}
          onEdit={() => {
            subPage.open(editPage(opened.id), draftOfOrder(opened));
          }}
          onDeleted={subPage.back}
        />
      );
    }
    return (
      <OverviewPage
        period={period}
        onPeriod={setPeriod}
        onAdd={() => {
          setDroppedFile(null);
          subPage.open(NEW_PAGE, emptyDraft(todayIso()));
        }}
        onOpen={subPage.open}
      />
    );
  }
}
