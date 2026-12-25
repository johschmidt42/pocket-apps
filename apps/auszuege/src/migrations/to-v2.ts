import type { Migration } from "@pocket-apps/core/data-file/shape";
import { z } from "zod";

/** The parts of schema version 1 (Auszüge 1.0) that change. All other fields stay as they are. */
const v1 = z.looseObject({
  statements: z.array(z.looseObject({ bookings: z.array(z.looseObject({ id: z.string() })) })),
});

/** Version 2 gives each statement and each booking a note of the user. "" is no note. */
export const toV2: Migration = (data) => {
  const old = v1.parse(data);
  return {
    ...old,
    statements: old.statements.map((statement) => ({
      ...statement,
      note: "",
      bookings: statement.bookings.map((booking) => ({ ...booking, note: "" })),
    })),
  };
};
