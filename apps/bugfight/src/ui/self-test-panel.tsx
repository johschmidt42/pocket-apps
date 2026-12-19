import type { SelfTestInfo } from "../game/self-test.ts";
import { BackButton } from "./back-button.tsx";
import type { BenchmarkSave } from "./use-benchmark-file.ts";
import { useTexts } from "./texts.ts";

/** The self-test: a small line while it plays, then its table, and whether the table is in the data folder. */
export function SelfTestPanel({
  test,
  saved,
  onClose,
}: {
  test: SelfTestInfo;
  saved: BenchmarkSave;
  onClose: () => void;
}) {
  const { selfTest: texts, levelNames, ...names } = useTexts();
  if (test.step !== null) {
    return (
      <p className="pointer-events-none absolute top-[1.5%] right-[1%] rounded-[0.4cqw] bg-[rgb(7_11_8/0.7)] px-[0.6cqw] py-[0.2cqw] text-[1.1cqw] font-bold">
        {texts.running} {test.number} / {test.fights}
      </p>
    );
  }
  const screen = `${String(window.innerWidth)} × ${String(window.innerHeight)} × ${String(window.devicePixelRatio)}`;
  const rows = test.lines.map((line, index) => ({
    ...line,
    again: test.lines.findIndex((one) => one.level === line.level) < index,
  }));
  return (
    <section
      aria-label={texts.title}
      className="absolute inset-0 grid content-center justify-items-center gap-[0.8cqw] bg-[rgb(7_11_8/0.92)]"
    >
      <h2 className="text-[2cqw] font-bold">
        {texts.title} · {__POCKET_APP__.version} · {screen}
      </h2>
      <p className="text-[1.3cqw]">
        {names.frameLimit}: {names.frameLimitNames[test.settings.limit]} · {names.resolution}:{" "}
        {names.resolutionNames[test.settings.resolution]}
      </p>
      <table className="text-right text-[1.3cqw] tabular-nums [&_td]:px-[0.8cqw] [&_td]:py-[0.1cqw] [&_th]:px-[0.8cqw]">
        <thead>
          <tr>
            <th scope="col" className="text-left">
              {texts.fight}
            </th>
            {texts.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ level, again, ...result }) => (
            <tr key={`${level}${again ? " again" : ""}`} className="border-t border-[#f4f7ee]/20">
              <th scope="row" className="text-left">
                {again ? texts.again(levelNames[level]) : levelNames[level]}
              </th>
              <td className="font-bold">{result.picturesPerSecond.toFixed(1)}</td>
              <td>{Math.round(result.pixels * 100)} %</td>
              <td>{result.late}</td>
              <td>{result.longest.toFixed(0)}</td>
              <td>{result.work.toFixed(1)}</td>
              <td>{result.mostWork.toFixed(0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[1.1cqw] text-[#e6d2ad]">{texts.tableInfo}</p>
      <p role="status" className="text-[1.1cqw] font-bold">
        {saved !== null && texts.saved[saved]}
      </p>
      <BackButton onBack={onClose} />
    </section>
  );
}
