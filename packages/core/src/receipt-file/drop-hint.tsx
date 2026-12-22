import { FileUp } from "lucide-react";

/** The hint over the whole page while the user drags a file over it. */
export function DropHint({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-primary px-10 py-12 text-center">
        <FileUp aria-hidden="true" className="size-10" />
        <p className="text-lg font-semibold">Foto oder PDF hier ablegen</p>
      </div>
    </div>
  );
}
