// The open form of a recipe as data of its sub-page in the browser history. A reload and the
// back and forward buttons then keep what the user typed, without browser storage.
import { aiUsageSchema } from "@pocket-apps/core/ai";
import { z } from "zod";
import { draftSchema } from "./recipe-draft.ts";

const openFormSchema = z.object({
  /** The form as the user typed it. */
  draft: draftSchema,
  /** The cost of the request of the AI that read the recipe. `null`: no AI. */
  aiUsage: aiUsageSchema.nullable(),
});

export type OpenForm = z.infer<typeof openFormSchema>;

/** The open form in the data of a sub-page. `null`: no form, or data of another shape. */
export function readOpenForm(data: unknown): OpenForm | null {
  const form = openFormSchema.safeParse(data);
  return form.success ? form.data : null;
}
