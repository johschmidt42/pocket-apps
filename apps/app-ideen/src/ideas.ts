import type { Idea, IdeaList } from "./schema.ts";

/** The fields of an idea that the user can change. */
export type IdeaChanges = Pick<Idea, "title" | "description">;

/** Adds an idea at the end. Ignores an empty title. */
export function addIdea(list: IdeaList, idea: Idea): IdeaList {
  const title = idea.title.trim();
  if (title === "") return list;
  return {
    ...list,
    ideas: [...list.ideas, { id: idea.id, title, description: idea.description.trim() }],
  };
}

export function removeIdea(list: IdeaList, id: string): IdeaList {
  return { ...list, ideas: list.ideas.filter((idea) => idea.id !== id) };
}

/** Gives the idea `id` a new title and description, trimmed. Ignores an empty title. */
export function editIdea(list: IdeaList, id: string, changes: IdeaChanges): IdeaList {
  const title = changes.title.trim();
  if (title === "") return list;
  return {
    ...list,
    ideas: list.ideas.map((idea) =>
      idea.id === id ? { ...idea, title, description: changes.description.trim() } : idea,
    ),
  };
}
