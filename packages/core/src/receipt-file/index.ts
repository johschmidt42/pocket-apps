// The file of a receipt (a photo or a PDF file) for apps that keep receipts: drop and paste, the
// message to the AI, the name in the app folder, and the view of the saved file.
export { DropHint } from "./drop-hint.tsx";
export { firstReceiptFile, isReceiptFile, pastedFile, useFileDrop } from "./file-drop.ts";
export { fileSize, receiptFileMessage } from "./file-message.ts";
export { slugWords, uniqueName } from "./file-names.ts";
export { fileExtension, mediaType } from "./file-types.ts";
export {
  ReceiptFileCard,
  type ReceiptFileCardProps,
  type ReceiptFileTexts,
} from "./receipt-file-card.tsx";
export { useFolderFile, type FolderFile } from "./folder-file.ts";
export {
  ReceiptFileView,
  type ReceiptFileViewProps,
  type StoredReceiptFile,
} from "./receipt-file-view.tsx";
export { removeOldFile, storeReceiptFile, type StoreReceiptFileOptions } from "./store-file.ts";
