import { RecipeBookView } from "./recipe-book-view.tsx";
import { DataFileProvider } from "./schema.ts";

export function App() {
  return (
    <DataFileProvider>
      <RecipeBookView />
    </DataFileProvider>
  );
}
