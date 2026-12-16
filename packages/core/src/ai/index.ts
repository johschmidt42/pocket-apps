// AI for the apps: the settings in the data folder (`ai/ai.json`), the keys in the browser,
// the dialog to set them up, and the requests to the provider.
// An app uses `useAi()`: `ask()` sends a request and gives a parsed answer.
export { aiChatAnswerSchema, type AiChatAnswer, type AiChatPage } from "./ai-chat-answer.ts";
export { AiChatDialog, type AiChatDialogProps } from "./ai-chat-dialog.tsx";
export { AiChatTurns, type AiChatTurn, type AiChatTurnsProps } from "./ai-chat-turns.tsx";
export { AI_NOT_READY_HINT, AiButton } from "./ai-button.tsx";
export { AiDataNotice, type AiDataNoticeProps } from "./ai-data-notice.tsx";
export { AiGate, type AiGateProps, type ReadyAi } from "./ai-gate.tsx";
export { AiReadForm, type AiReadFormProps, type AiUserMessage } from "./ai-read-form.tsx";
export { AiSettingsButton } from "./ai-settings-button.tsx";
export { AiSettingsDialog, type AiSettingsDialogProps } from "./ai-settings-dialog.tsx";
export { AiSetupNotice, type AiSetupNoticeProps } from "./ai-setup-notice.tsx";
export { AiUsageSummary, type AiUsageSummaryProps } from "./ai-usage-summary.tsx";
export {
  aiMessage,
  type AiFailure,
  type AiMessage,
  type AiRequest,
  type AiResult,
  type AskAi,
} from "./ask.ts";
export { checkKey, type AiModel, type KeyCheck } from "./check-key.ts";
export {
  imageForAi,
  imageMessage,
  MAX_IMAGE_EDGE,
  type AiImage,
  type ImageCheck,
} from "./images.ts";
export { MAX_PDF_BYTES, pdfForAi, pdfMessage, type AiPdf, type PdfCheck } from "./pdfs.ts";
export { addUsage, aiUsageSchema, formatUsage, type AiUsage } from "./pricing.ts";
export {
  activeAccess,
  AI_PROVIDER_LABELS,
  AI_PROVIDERS,
  aiReadiness,
  KEY_WARNING_DAYS,
  type AiAccess,
  type AiKeyDates,
  type AiKeys,
  type AiReadiness,
  type AiProvider,
  type AiSettings,
  type AiSetup,
} from "./settings.ts";
export { TEST_AI, useAi, type AiState } from "./use-ai.ts";
export { useAiReadiness, type AiReadinessState } from "./use-ai-readiness.ts";
export { useAiSettings, type AiSettingsSource, type AiSettingsState } from "./use-ai-settings.ts";
