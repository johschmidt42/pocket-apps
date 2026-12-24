import { describe, expect, it } from "vitest";
import {
  byMonth,
  duplicateOf,
  fileBaseName,
  ordersIn,
  removeOrder,
  saveOrder,
  securitiesOf,
  securityKey,
  sumsBySecurity,
  takenNames,
  yearsOf,
} from "./orders.ts";
import { APPLE, APPLE_SALE, testData, WORLD, WORLD_2024 } from "./test-data.ts";
import { timelineOf } from "./timeline-scale.ts";

const ALL = { year: null, security: null };

describe("orders", () => {
  it("gives each security once", () => {
    expect(securitiesOf(testData()).map(({ name, index }) => [name, index])).toEqual([
      ["iShares Core MSCI World UCITS ETF (Acc)", 0],
      ["Apple", 1],
    ]);
    expect(securityKey({ isin: "", wkn: "A0RPWH", name: "World" })).toBe("A0RPWH");
    expect(securityKey({ isin: "", wkn: "", name: " World " })).toBe("world");
  });

  it("filters by year and security, the newest first", () => {
    const ids = (period: Parameters<typeof ordersIn>[1]) =>
      ordersIn(testData(), period).map(({ id }) => id);
    expect(ids(ALL)).toEqual(["o4", "o3", "o1", "o2"]);
    expect(ids({ year: 2024, security: null })).toEqual(["o2"]);
    expect(ids({ year: 2025, security: APPLE.isin })).toEqual(["o4", "o3"]);
    expect(yearsOf(testData())).toEqual([2025, 2024]);
    expect(byMonth(ordersIn(testData(), ALL)).map(({ month }) => month)).toEqual([
      "2025-06",
      "2025-01",
      "2024-03",
    ]);
  });

  it("adds up purchases and sales of each security", () => {
    const items = sumsBySecurity(securitiesOf(testData()), [APPLE, APPLE_SALE]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      security: { name: "Apple" },
      sums: {
        buys: 1,
        sells: 1,
        boughtCents: 41_000,
        soldCents: 22_500,
        boughtShares: 2,
        soldShares: 1,
      },
    });
  });

  it("finds a duplicate, but not another order with its own number", () => {
    const data = testData();
    expect(duplicateOf(data, WORLD, null)?.id).toBe("o1");
    expect(duplicateOf(data, WORLD, "o1")).toBeNull();
    expect(duplicateOf(data, { ...WORLD, orderNumber: "" }, null)?.id).toBe("o1");
    expect(duplicateOf(data, { ...WORLD, orderNumber: "333333/33.00" }, null)).toBeNull();
    expect(duplicateOf(data, { ...WORLD, kind: "sell" }, null)).toBeNull();
  });

  it("gives the new name of a security to all its orders", () => {
    const { orders } = saveOrder(testData(), { ...WORLD, name: "Welt" });
    expect(orders.map(({ name }) => name)).toEqual(["Welt", "Welt", "Apple", "Apple"]);
  });

  it("keeps one security if an order misses a number", () => {
    const typed = { ...WORLD, id: "o5", isin: "", wkn: "" };
    const start = saveOrder({ orders: [] }, typed);
    // The AI finds the numbers later: the typed order gets them too.
    const both = saveOrder(start, WORLD);
    expect(securitiesOf(both)).toHaveLength(1);
    expect(both.orders[0]).toMatchObject({ isin: WORLD.isin, wkn: WORLD.wkn });
    // The other way round: the new order gets the ISIN of the known one.
    const byWkn = saveOrder(testData(), { ...typed, name: "Welt", wkn: WORLD.wkn });
    expect(byWkn.orders[4]?.isin).toBe(WORLD.isin);
    expect(securitiesOf(byWkn).map(({ name }) => name)).toEqual(["Welt", "Apple"]);
  });

  it("saves and removes an order", () => {
    const data = testData();
    expect(saveOrder(data, { ...APPLE, id: "o5" }).orders).toHaveLength(5);
    expect(saveOrder(data, { ...APPLE, shares: 3 }).orders[2]?.shares).toBe(3);
    expect(removeOrder(data, "o1").orders.map(({ id }) => id)).toEqual(["o2", "o3", "o4"]);
  });

  it("names the file of an order", () => {
    expect(fileBaseName(WORLD)).toBe("2025-01-20-kauf-a0rpwh");
    expect(fileBaseName({ ...APPLE_SALE, wkn: "" })).toBe("2025-06-02-verkauf-us0378331005");
    expect(fileBaseName({ ...APPLE, wkn: "", isin: "" })).toBe("2025-01-21-kauf-apple");
    expect([...takenNames(testData(), "")]).toEqual(["2025-01-20-kauf-a0rpwh.pdf"]);
    expect(takenNames(testData(), "o1").size).toBe(0);
  });
});

describe("the timeline", () => {
  const securities = securitiesOf(testData());

  it("has a column for each month if there are several years", () => {
    const { years, bars, up, down } = timelineOf(testData().orders, securities);
    expect(years).toEqual([2024, 2025]);
    expect(up).toBe(91_000);
    expect(down).toBe(22_500);
    // The two purchases of January 2025 are one column: Apple is on top of the World.
    expect(bars.filter(({ at }) => at === 12.5)).toMatchObject([
      { kind: "buy", from: 0, cents: 50_000, color: 0 },
      { kind: "buy", from: 50_000, cents: 41_000, color: 1 },
    ]);
    expect(bars.find(({ kind }) => kind === "sell")).toMatchObject({ at: 17.5, from: 0 });
  });

  it("has a column for each day in one year, and keeps the years without orders", () => {
    const { years, bars, up } = timelineOf([WORLD, APPLE], securities);
    expect(years).toEqual([2025]);
    expect(up).toBe(50_000);
    expect(bars.map(({ at }) => at)).toEqual([19.5 / 31, 20.5 / 31]);
    expect(timelineOf([{ ...WORLD_2024, date: "2022-01-01" }, WORLD], securities).years).toEqual([
      2022, 2023, 2024, 2025,
    ]);
  });
});
