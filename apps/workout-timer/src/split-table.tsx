import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@pocket-apps/ui/components/table";
import { formatClock, type RoundSplit } from "./timer.ts";

/** The time of each round and the split time after it, both without the rests. */
export function SplitTable({ splits }: { splits: readonly RoundSplit[] }) {
  return (
    <div className="mt-2 flex w-full flex-col gap-1">
      <h3 className="text-left text-sm font-semibold">Zeiten ohne Pausen</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Runde</TableHead>
            <TableHead className="text-right">Rundenzeit</TableHead>
            <TableHead className="text-right">Gesamt</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {splits.map(({ round, seconds, totalSeconds }) => (
            <TableRow key={round}>
              <TableCell className="text-left tabular-nums">{round}</TableCell>
              <TableCell className="text-right tabular-nums">{formatClock(seconds)}</TableCell>
              <TableCell className="text-right font-semibold tabular-nums">
                {formatClock(totalSeconds)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
