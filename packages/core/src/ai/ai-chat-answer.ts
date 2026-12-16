// The answer and the instructions of a chat about one thing (`AiChat`).
import { z } from "zod";

/** The answer of the AI in each round of a chat. */
export const aiChatAnswerSchema = z.object({
  answer: z.string().describe("The answer for the user, in German, as plain text."),
  followUps: z
    .array(z.string())
    .describe(
      "Two or three short questions in German that the user may want to ask next, as the user would write them. Can be empty.",
    ),
  pageNotes: z
    .string()
    .nullable()
    .describe(
      "Only if you read the page in this answer: the facts of the page that can help later, in English, at most 100 words. Else null.",
    ),
});

export type AiChatAnswer = z.infer<typeof aiChatAnswerSchema>;

/** A web page that the AI can read in the chat. Only Claude reads it. */
export type AiChatPage = {
  url: string;
  /** The name of the website, for example "crossfit.com". */
  site: string;
  /**
   * Why the AI reads the page, in English. The rule reads "Read it only when the question needs
   * facts from it, <readFor>.", for example with "for example the official scaling".
   */
  readFor: string;
};

/**
 * The instructions of a chat: the instructions of the app, then the rules for each answer. They stay the
 * same in all rounds (cache of the provider).
 */
export function aiChatInstructions(instructions: string, page: AiChatPage | null): string {
  return [
    instructions,
    "",
    "Rules for each answer:",
    "- Answer in German, with du. Be short: at most about 120 words, unless the user asks for",
    '  more. Plain text without Markdown: no **, no #. For a list, start each line with "– ".',
    "- Say clearly when you are not sure. Never invent facts.",
    "- If a question is not about the topic, answer in one sentence and lead back to it.",
    "- followUps: questions that fit the next step. Not a question that you already answered.",
    ...(page
      ? [
          "- The first message has the address of a page that you can read with web_fetch. Read",
          `  it only when the question needs facts from it, ${page.readFor}. Else your knowledge is`,
          "  enough. If an earlier answer has pageNotes, use them and do not read the page again.",
          "  If the page cannot be read, answer from your knowledge and say so in one sentence.",
        ]
      : ["- You cannot read web pages. Answer from your knowledge."]),
  ].join("\n");
}
