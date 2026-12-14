import { useTexts } from "./texts.ts";

/** The golden word "Use" on the tag of a thing that Seven owns and does not use: a click uses it. */
export function UseTag() {
  const texts = useTexts();
  return (
    <span className="rounded-full bg-[#ffd84a] px-[0.8cqw] py-[0.1cqw] text-[#2a1405]">
      {texts.wear}
    </span>
  );
}
