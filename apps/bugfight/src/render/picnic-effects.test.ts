import { describe, expect, it, vi } from "vitest";
import { isPicnicEvent, picnicEffects, type PicnicEvent } from "./picnic-effects.ts";

const AT = { x: 12, y: 34 };

describe("the effects of the fly swatter and the popcorn", () => {
  it("knows their events", () => {
    expect(isPicnicEvent({ type: "swat-mark", ...AT })).toBe(true);
    expect(isPicnicEvent({ type: "wave-cleared" })).toBe(false);
  });

  it("shakes the picture most for the last stroke and for the giant kernel", () => {
    const burst = vi.fn();
    const shake = (event: PicnicEvent) => picnicEffects(event, { burst } as never);
    const slam = { type: "swat-slam", ...AT, tool: "red", last: false } as const;
    expect(shake({ ...slam, last: true })).toBeGreaterThan(shake(slam));
    expect(shake({ ...slam, tool: "paper" })).toBeGreaterThan(shake(slam));
    const pop = { type: "kernel-pop", ...AT, size: "small", number: 1 } as const;
    expect(shake({ ...pop, size: "giant" })).toBeGreaterThan(shake({ ...pop, size: "big" }));
    expect(shake({ ...pop, size: "big" })).toBeGreaterThan(shake(pop));
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "chip" }));
  });

  it("has an effect for each event but the two marks", () => {
    const plain = [
      "swat-broken",
      "pan-rattle",
      "kernel-jump",
      "kernel-split",
      "big-chain",
      "muffin-burnt",
      "kernel-out",
      "muffin-saved",
    ] as const;
    for (const type of plain) {
      const burst = vi.fn();
      picnicEffects({ type, ...AT }, { burst } as never);
      expect(burst).toHaveBeenCalled();
    }
    const burst = vi.fn();
    picnicEffects({ type: "fly-squashed", id: 1, ...AT, count: 2 }, {
      burst,
    } as never);
    expect(burst).toHaveBeenCalledTimes(1);
    picnicEffects({ type: "swat-mark", ...AT }, { burst } as never);
    picnicEffects({ type: "swat-sweep", ...AT }, { burst } as never);
    expect(burst).toHaveBeenCalledTimes(1);
  });
});
