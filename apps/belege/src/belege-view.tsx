import type { AskAi } from "@pocket-apps/core/ai";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { useState, type ReactNode } from "react";
import { DropHint } from "./drop-hint.tsx";
import { useFileDrop } from "./file-drop.ts";
import { draftOfReceipt, draftSchema, emptyDraft, type Draft } from "./draft.ts";
import { GroupsPage } from "./groups-page.tsx";
import type { ShrinkPhoto } from "./photo.ts";
import { editPage, GROUPS_PAGE, NEW_PAGE, pageOf } from "./pages.ts";
import { ReceiptDetail } from "./receipt-detail.tsx";
import { ReceiptFormPage } from "./receipt-form-page.tsx";
import { yearOf } from "./receipts.ts";
import { useDataFile, type Group, type Receipt } from "./schema.ts";
import { YearView } from "./year-view.tsx";

/** Today as "YYYY-MM-DD", in the time zone of the device. */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${String(now.getFullYear())}-${month}-${day}`;
}

/** The main page and the sub-pages. Use it only inside `DataFileProvider`. */
export function BelegeView({
  ask,
  shrinkPhoto,
}: {
  ask: AskAi | undefined;
  shrinkPhoto: ShrinkPhoto;
}) {
  const { data } = useDataFile();
  const subPage = useSubPage();
  // The year and the group of the main page. They stay while a sub-page shows.
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [chosenGroupId, setGroupId] = useState<string | null>(null);
  // A file that the user dropped or pasted outside of a form: the form of a new receipt takes it.
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const page = pageOf(subPage.page);
  const showsForm =
    page.kind === "new" ||
    (page.kind === "edit" && data.receipts.some((item) => item.id === page.receiptId));
  // The form takes a dropped file itself. On each other page, it opens a new receipt. Without
  // this, the browser would open the file in place of the app.
  const dragging = useFileDrop(showsForm ? null : openWithFile);
  const foundGroup = data.groups.find((item) => item.id === chosenGroupId) ?? data.groups[0];
  // The schema keeps at least one group.
  if (!foundGroup) return null;
  const group: Group = foundGroup;

  /** Opens the form of a new receipt with a dropped or pasted file. */
  function openWithFile(file: File) {
    setDroppedFile(file);
    subPage.open(NEW_PAGE, { ...emptyDraft(group, today()), fileName: file.name });
  }

  /** The form of the sub-page: from the browser history, or else `fallback`. */
  function draftOr(fallback: Draft): Draft {
    const parsed = draftSchema.safeParse(subPage.data);
    return parsed.success ? parsed.data : fallback;
  }

  /** Shows a saved receipt. Its group and its year show when the user goes back. */
  function showSaved(receipt: Receipt) {
    setGroupId(receipt.groupId);
    setYear(yearOf(receipt));
    subPage.open(receipt.id);
  }

  return (
    <>
      <DropHint show={dragging} />
      {content()}
    </>
  );

  /** The page of the hash. */
  function content(): ReactNode {
    switch (page.kind) {
      case "new":
        return (
          <ReceiptFormPage
            key="new"
            receipt={null}
            initialFile={droppedFile}
            onInitialFileRead={() => {
              setDroppedFile(null);
            }}
            draft={draftOr(emptyDraft(group, today()))}
            ask={ask}
            onDraft={subPage.setData}
            onSaved={showSaved}
            onCancel={subPage.back}
          />
        );
      case "edit": {
        const receipt = data.receipts.find((item) => item.id === page.receiptId);
        if (!receipt) break;
        return (
          <ReceiptFormPage
            key={receipt.id}
            receipt={receipt}
            initialFile={null}
            onInitialFileRead={() => undefined}
            draft={draftOr(draftOfReceipt(receipt, data.groups))}
            ask={ask}
            onDraft={subPage.setData}
            onSaved={showSaved}
            onCancel={() => {
              subPage.open(receipt.id);
            }}
          />
        );
      }
      case "receipt": {
        const receipt = data.receipts.find((item) => item.id === page.receiptId);
        if (!receipt) break;
        return (
          <ReceiptDetail
            receipt={receipt}
            onBack={subPage.back}
            onEdit={() => {
              subPage.open(editPage(receipt.id), draftOfReceipt(receipt, data.groups));
            }}
            onDeleted={subPage.back}
            shrinkPhoto={shrinkPhoto}
          />
        );
      }
      case "groups":
        return <GroupsPage onBack={subPage.back} />;
      case "main":
        break;
    }
    return (
      <YearView
        year={year}
        group={group}
        onYear={setYear}
        onGroup={setGroupId}
        onAdd={() => {
          setDroppedFile(null);
          subPage.open(NEW_PAGE, emptyDraft(group, today()));
        }}
        onOpen={subPage.open}
        onGroups={() => {
          subPage.open(GROUPS_PAGE);
        }}
      />
    );
  }
}
