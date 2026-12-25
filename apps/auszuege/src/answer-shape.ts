// What an AI writes for one statement. The app and the automation use it, so this file has no
// browser code.

import { z } from "zod";
import { ACCOUNT_KINDS } from "./data-shape.ts";

/** One statement in the file. All amounts are in euros. Empty fields are `null`: OpenAI needs every field. */
export const statementAnswerSchema = z.object({
  bank: z.string(),
  kind: z.enum(ACCOUNT_KINDS),
  name: z.string(),
  number: z.string().nullable(),
  label: z.string().nullable(),
  from: z.string().nullable(),
  to: z.string().nullable(),
  opening: z.number().nullable(),
  closing: z.number().nullable(),
  bookings: z.array(
    z.object({
      date: z.string(),
      amount: z.number(),
      party: z.string().nullable(),
      purpose: z.string().nullable(),
      type: z.string().nullable(),
      page: z.number().nullable(),
    }),
  ),
  holdings: z.array(
    z.object({
      name: z.string(),
      isin: z.string().nullable(),
      wkn: z.string().nullable(),
      shares: z.number(),
      price: z.number().nullable(),
      value: z.number(),
      page: z.number().nullable(),
    }),
  ),
});

export type StatementAnswer = z.infer<typeof statementAnswerSchema>;
