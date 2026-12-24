import { vi } from "vitest";

/**
 * For the unit tests of the pictures: jsdom has no canvas. This context takes each call and keeps each property. `painted` runs
 * for each shape that the code paints.
 */
export function fakeContext(painted: () => void = () => undefined): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {
    ...{ fill: painted, fillRect: painted, stroke: painted, drawImage: painted },
  };
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- a fake for unit tests: it has no real type
  return new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  }) as never;
}

/** Each canvas of the test gets a context that takes each call and does nothing. */
export function fakeCanvas() {
  return (
    vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- `getContext` has many forms, the fake has one
      .mockImplementation((() => fakeContext()) as never)
  );
}
