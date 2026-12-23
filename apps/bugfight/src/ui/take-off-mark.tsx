import { useTexts } from "./texts.ts";

/** The mark on the tag of a talisman or a special weapon that Seven uses: a click takes it off. */
export function TakeOffMark() {
  const texts = useTexts();
  return (
    <span className="rounded-full border-[0.12cqw] border-[#e9dcc0]/70 px-[0.8cqw] py-[0.05cqw] text-[0.95cqw]">
      {texts.takeOff}
    </span>
  );
}
