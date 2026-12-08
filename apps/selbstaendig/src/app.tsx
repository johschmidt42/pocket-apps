import { Pages } from "./pages.tsx";
import { DataFileProvider } from "./schema.ts";

export function App() {
  return (
    <DataFileProvider>
      <main className="mx-auto max-w-3xl p-4">
        <Pages />
      </main>
    </DataFileProvider>
  );
}
