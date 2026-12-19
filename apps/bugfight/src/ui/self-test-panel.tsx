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
  const texts = useTexts().selfTest;
  if (test.step !== null) {
    return (
      <p className="pointer-events-none absolute top-[1.5%] right-[1%] rounded-[0.4cqw] bg-[rgb(7_11_8/0.7)] px-[0.6cqw] py-[0.2cqw] text-[1.1cqw] font-bold">
        {texts.running} {test.number} / {test.steps}
      </p>
    );
  }
  const screen = `${String(window.innerWidth)} × ${String(window.innerHeight)} × ${String(window.devicePixelRatio)}`;
  return (
    <section
      aria-label={texts.title}
      className="absolute inset-0 grid content-center justify-items-center gap-[1.5cqw] bg-[rgb(7_11_8/0.92)]"
    >
      <h2 className="text-[2.4cqw] font-bold">
        {texts.title} · {__POCKET_APP__.version} · {screen}
      </h2>
      <table className="text-right text-[1.55cqw] tabular-nums [&_td]:px-[1.1cqw] [&_td]:py-[0.2cqw] [&_th]:px-[1.1cqw]">
        <thead>
          <tr>
            <th scope="col" className="text-left">
              {texts.without}
            </th>
            {texts.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {test.lines.map((line) => (
            <tr key={line.name} className="border-t border-[#f4f7ee]/20">
              <th scope="row" className="text-left">
                {texts.names[line.name]}
              </th>
              <td className="font-bold">{line.picturesPerSecond.toFixed(1)}</td>
              <td>{line.late}</td>
              <td>{line.longest.toFixed(0)}</td>
              <td>{line.work.toFixed(1)}</td>
              <td>{line.mostWork.toFixed(0)}</td>
              <td className="font-bold">{line.draw.done.toFixed(1)}</td>
              <td>{line.draw.sent.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[1.3cqw] text-[#e6d2ad]">{texts.info}</p>
      <p role="status" className="text-[1.3cqw] font-bold">
        {saved !== null && texts.saved[saved]}
      </p>
      <BackButton onBack={onClose} />
    </section>
  );
}
