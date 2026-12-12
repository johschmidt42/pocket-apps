import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** A document of schema version 5. Its place in OneDrive is `null` without a check. */
const v5Document = z.looseObject({
  link: z.string(),
  oneDrive: z
    .object({
      folder: z.string(),
      fileName: z.string(),
      found: z.boolean(),
      checkedAt: z.string(),
    })
    .nullable(),
});

/** An item of schema version 5 with documents: a fact, an earlier value, a partner, a project, a step. */
const v5Owner = { documents: z.array(v5Document) };

/** A fact of schema version 5, with its earlier values. */
const v5Fact = z.looseObject({ ...v5Owner, earlier: z.array(z.looseObject(v5Owner)) });

/** The facts of a group, a client or a platform of schema version 5, and of its earlier states. */
const v5Facts = {
  facts: z.array(v5Fact),
  earlier: z.array(z.looseObject({ facts: z.array(v5Fact) })),
};

/** The data of schema version 5: a document can have a place only in OneDrive. */
const v5 = z.object({
  groups: z.array(z.looseObject(v5Facts)),
  clients: z.array(z.looseObject({ ...v5Facts, ...v5Owner })),
  platforms: z.array(z.looseObject({ ...v5Facts, ...v5Owner })),
  projects: z.array(z.looseObject(v5Owner)),
  applications: z.array(z.looseObject({ steps: z.array(z.looseObject(v5Owner)) })),
});

/** The ID of the file in a link to OneDrive: the field "id" of the address. "": there is none. */
function fileIdOf(link: string): string {
  return URL.canParse(link) ? (new URL(link).searchParams.get("id") ?? "") : "";
}

/** A document with `cloudFile` in place of `oneDrive`. */
function withCloudFile({ oneDrive, ...document }: z.infer<typeof v5Document>) {
  const fileId = fileIdOf(document.link);
  const cloudFile =
    oneDrive === null || fileId === "" ? null : { service: "onedrive", fileId, ...oneDrive };
  return { ...document, cloudFile };
}

function withCloudFiles<T extends z.infer<z.ZodObject<typeof v5Owner>>>(owner: T) {
  return { ...owner, documents: owner.documents.map(withCloudFile) };
}

/**
 * Version 6 knows files in OneDrive and in Dropbox: `cloudFile` takes the place of `oneDrive`. It
 * also has the cloud and the ID of the file. The old places are all in OneDrive, and their links
 * have the ID. A place without an ID in its link becomes `null`.
 */
export const toV6: Migration = (data) => {
  const old = v5.parse(data);
  const upgradeFact = (fact: z.infer<typeof v5Fact>) => ({
    ...withCloudFiles(fact),
    earlier: fact.earlier.map(withCloudFiles),
  });
  const upgradeFacts = <T extends z.infer<z.ZodObject<typeof v5Facts>>>(item: T) => ({
    ...item,
    facts: item.facts.map(upgradeFact),
    earlier: item.earlier.map((state) => ({ ...state, facts: state.facts.map(upgradeFact) })),
  });
  return {
    groups: old.groups.map(upgradeFacts),
    clients: old.clients.map((client) => withCloudFiles(upgradeFacts(client))),
    platforms: old.platforms.map((platform) => withCloudFiles(upgradeFacts(platform))),
    projects: old.projects.map(withCloudFiles),
    applications: old.applications.map((application) => ({
      ...application,
      steps: application.steps.map(withCloudFiles),
    })),
  };
};
