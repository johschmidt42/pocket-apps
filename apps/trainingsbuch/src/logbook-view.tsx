import { AiButton, type AskAi } from "@pocket-apps/core/ai";
import { isOneOf } from "@pocket-apps/core/one-of";
import { useSubPage } from "@pocket-apps/core/sub-page";
import { Button } from "@pocket-apps/ui/components/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pocket-apps/ui/components/tabs";
import { SortHint } from "@pocket-apps/ui/sort-hint";
import { Dumbbell, History, ListCheck, PersonStanding, Plus, Sparkles, Star } from "lucide-react";
import { useState } from "react";
import { AiEntryDialog, type AiEntryState } from "./ai-entry-dialog.tsx";
import { WorkoutChatDialog } from "./workout-chat-dialog.tsx";
import { NO_EXERCISE_FILTER, type ExerciseFilter } from "./exercise-filter.ts";
import { ExerciseLibrary } from "./exercise-library.tsx";
import { HistoryList } from "./history-list.tsx";
import {
  LIST_LABELS,
  LISTS,
  inListsOf,
  moveInList,
  stepInList,
  toggleInList,
  workoutsOf,
} from "./lists.ts";
import { ResultDialog, type ResultDraft } from "./result-dialog.tsx";
import { photoFilesOf } from "./photo-files.ts";
import { useDataFile, type Result } from "./schema.ts";
import { WorkoutDetail } from "./workout-detail.tsx";
import { WorkoutDialog, type WorkoutDialogState } from "./workout-dialog.tsx";
import { SortedList } from "./sorted-list.tsx";
import { WorkoutList } from "./workout-list.tsx";
import {
  allWorkouts,
  type Filter,
  type StatusFilter,
  newestFirst,
  removeQuestion,
  removeResult,
  removeWorkout,
  resultsOf,
  upsertResult,
  upsertWorkout,
  type Workout,
} from "./workouts.ts";

const TABS = ["workouts", "upNext", "favorites", "history", "exercises"] as const;
type Tab = (typeof TABS)[number];

/** The name and the symbol of each tab. The lists have the symbols of the marks on the cards. */
const TAB_INFO: Record<Tab, { label: string; Icon: typeof Star }> = {
  workouts: { label: "Workouts", Icon: Dumbbell },
  upNext: { label: LIST_LABELS.upNext, Icon: ListCheck },
  favorites: { label: LIST_LABELS.favorites, Icon: Star },
  history: { label: "Verlauf", Icon: History },
  exercises: { label: "Übungen", Icon: PersonStanding },
};

export type LogbookViewProps = {
  /** Only for tests: a fake for the requests to the AI. */
  ask?: AskAi | undefined;
};

/**
 * The whole app: the workout list, the lists of the user, the history, all exercises and one
 * open workout.
 */
export function LogbookView({ ask }: LogbookViewProps) {
  const { data, update, files } = useDataFile();
  // The open workout is a sub-page: the back button of the browser shows the list again.
  const { page: openId, open: openWorkout, back: closeWorkout } = useSubPage();
  const [tab, setTab] = useState<Tab>("workouts");
  const [search, setSearch] = useState("");
  const [librarySearch, setLibrarySearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [exercises, setExercises] = useState<ExerciseFilter>(NO_EXERCISE_FILTER);
  const [resultDraft, setResultDraft] = useState<ResultDraft | null>(null);
  // The new result that the user left for "Mit KI eintragen": it opens again when the AI closes.
  const [resultBeforeAi, setResultBeforeAi] = useState<ResultDraft | null>(null);
  const [workoutDialog, setWorkoutDialog] = useState<WorkoutDialogState>({ kind: "closed" });
  const [aiEntry, setAiEntry] = useState<AiEntryState>(null);
  // The chat keeps its workout after "close": then the dialog keeps its content while it fades out.
  const [chat, setChat] = useState<{ open: boolean; workout: Workout } | null>(null);

  /** Removes the photos of the chats of removed results. A photo that stays does no harm. */
  function removePhotos(results: readonly Result[]) {
    for (const name of photoFilesOf(results)) void files?.remove(name).catch(() => undefined);
  }

  const workouts = allWorkouts(data);
  const open = workouts.find((workout) => workout.id === openId) ?? null;
  const ownOpen = data.workouts.find((workout) => workout.id === openId) ?? null;
  const display = { units: data.units, loadsFor: data.loadsFor };

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <SortHint />
      {open ? (
        <WorkoutDetail
          workout={open}
          results={resultsOf(data, open.id)}
          display={display}
          inLists={inListsOf(data, open.id)}
          onToggleList={(list) => {
            update((current) => toggleInList(current, list, open.id));
          }}
          onDisplay={(next) => {
            update((current) => ({ ...current, ...next }));
          }}
          onBack={closeWorkout}
          onAddResult={() => {
            setResultDraft({ workout: open, result: null });
          }}
          onAskAi={() => {
            setChat({ open: true, workout: open });
          }}
          onEditResult={(result) => {
            setResultDraft({ workout: open, result });
          }}
          onRemoveResult={(result) => {
            if (!window.confirm("Dieses Ergebnis löschen?")) return;
            update((current) => removeResult(current, result.id));
            removePhotos([result]);
          }}
          ownActions={
            ownOpen && {
              onEdit: () => {
                const resultCount = resultsOf(data, ownOpen.id).length;
                setWorkoutDialog({ kind: "edit", workout: ownOpen, resultCount });
              },
              onRemove: () => {
                const question = removeQuestion(ownOpen.name, resultsOf(data, ownOpen.id).length);
                if (!window.confirm(question)) return;
                update((current) => removeWorkout(current, ownOpen.id));
                removePhotos(resultsOf(data, ownOpen.id));
                closeWorkout();
              },
            }
          }
        />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (isOneOf(TABS, value)) setTab(value);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Five names do not fit on a phone: there, only the open tab shows its name. */}
            <TabsList className="w-full sm:w-fit">
              {TABS.map((value) => {
                const { label, Icon } = TAB_INFO[value];
                return (
                  // The label names the tab also where its text does not show.
                  <TabsTrigger key={value} value={value} aria-label={label} className="group/tab">
                    <Icon data-icon="inline-start" />
                    <span
                      aria-hidden="true"
                      className="hidden group-data-active/tab:inline sm:inline"
                    >
                      {label}
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setWorkoutDialog({ kind: "new" });
                }}
              >
                <Plus data-icon="inline-start" />
                Eigenes Workout
              </Button>
              <AiButton
                onClick={() => {
                  setAiEntry({ focus: null });
                }}
              >
                <Sparkles data-icon="inline-start" />
                Mit KI eintragen
              </AiButton>
            </div>
          </div>

          <TabsContent value="workouts" className="flex flex-col gap-4">
            <h2 className="sr-only">Workouts</h2>
            <WorkoutList
              workouts={workouts}
              results={data.results}
              lists={data}
              display={display}
              search={search}
              onSearch={setSearch}
              filter={filter}
              onFilter={setFilter}
              status={status}
              onStatus={setStatus}
              exercises={exercises}
              onExercises={setExercises}
              onOpen={openWorkout}
            />
          </TabsContent>

          {LISTS.map((list) => (
            <TabsContent key={list} value={list} className="flex flex-col gap-4">
              <SortedList
                list={list}
                workouts={workoutsOf(data, list, workouts)}
                results={data.results}
                lists={data}
                display={display}
                onDrop={(draggedId, targetId, position) => {
                  update((current) => moveInList(current, list, draggedId, targetId, position));
                }}
                onStep={(workoutId, direction) => {
                  update((current) => stepInList(current, list, workoutId, direction));
                }}
                onRemove={(workoutId) => {
                  update((current) => toggleInList(current, list, workoutId));
                }}
                onOpen={openWorkout}
              />
            </TabsContent>
          ))}

          <TabsContent value="history" className="flex flex-col gap-4">
            <h2 className="sr-only">Verlauf</h2>
            <HistoryList
              results={newestFirst(data.results)}
              workouts={workouts}
              onOpen={openWorkout}
            />
          </TabsContent>

          <TabsContent value="exercises" className="flex flex-col gap-4">
            <h2 className="sr-only">Übungen</h2>
            <ExerciseLibrary search={librarySearch} onSearch={setLibrarySearch} />
          </TabsContent>
        </Tabs>
      )}

      <ResultDialog
        draft={resultDraft}
        onUseAi={(workout) => {
          setResultBeforeAi(resultDraft);
          setResultDraft(null);
          setAiEntry({ focus: workout });
        }}
        onSave={(result) => {
          update((current) => upsertResult(current, result));
          setResultDraft(null);
        }}
        onClose={() => {
          setResultDraft(null);
        }}
      />

      <WorkoutChatDialog
        open={chat?.open ?? false}
        workout={chat?.workout ?? null}
        results={chat ? resultsOf(data, chat.workout.id) : []}
        display={display}
        ask={ask}
        onClose={() => {
          setChat((current) => current && { ...current, open: false });
        }}
      />

      <AiEntryDialog
        state={aiEntry}
        ask={ask}
        onSave={({ newWorkout, result }) => {
          update((current) =>
            upsertResult(newWorkout ? upsertWorkout(current, newWorkout) : current, result),
          );
          setAiEntry(null);
          setResultBeforeAi(null);
          openWorkout(result.workoutId);
        }}
        onClose={() => {
          setAiEntry(null);
          // Back to "Ergebnis eintragen" if the user came from there.
          setResultDraft(resultBeforeAi);
          setResultBeforeAi(null);
        }}
      />

      <WorkoutDialog
        state={workoutDialog}
        ask={ask}
        takenNames={workouts
          .filter(
            (workout) => workoutDialog.kind !== "edit" || workout.id !== workoutDialog.workout.id,
          )
          .map((workout) => workout.name)}
        onSave={(workout) => {
          update((current) => upsertWorkout(current, workout));
          setWorkoutDialog({ kind: "closed" });
          openWorkout(workout.id);
        }}
        onClose={() => {
          setWorkoutDialog({ kind: "closed" });
        }}
      />
    </main>
  );
}
