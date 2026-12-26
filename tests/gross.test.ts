import test from "node:test";
import assert from "node:assert/strict";
import {
  parseGrossBoard,
  grossBoardFromRecords,
  grossBoardToRecords,
} from "../src/lib/gross-board";
import { GROSS_BOARD_SAMPLE as sample } from "../src/lib/gross-board-sample";
const meta = { fileName: "check" };
const read = (m: string[][]) => parseGrossBoard(m, meta)!;
test("Total $ survives header normalization", () => {
  const b = read(sample);
  assert.deepEqual(
    b.drivers.map((d) => d.revenueCheck),
    Array(5).fill("ok"),
  );
  assert.equal(b.fleetReported?.revenue, 40825);
  assert.equal(b.fleetRevenue, 40825);
  assert.equal(b.fleetMiles, 13598);
  assert.equal(b.warnings.length, 0);
});
test("a $250 mismatch survives a save and reload", () => {
  const m = structuredClone(sample);
  m[6][11] = "$7,950";
  const b = read(m),
    data = grossBoardToRecords(b);
  assert.equal(b.fleetRevenue, 40575);
  assert.ok(b.warnings.some((w) => w.includes("fleet row")));
  for (const v of [b, grossBoardFromRecords(data.headers, data.rows, meta)!]) {
    assert.ok(v.warnings.some((w) => w.includes("fleet row")));
    assert.equal(v.drivers[0].revenueCheck, "mismatch");
    assert.equal(v.drivers[0].mismatch, 250);
    assert.ok(v.warnings.some((w) => w.includes("DEMO DRIVER 1")));
  }
});
test("no total is different from zero", () => {
  const m = structuredClone(sample);
  m[6][11] = "";
  m[9][11] = "0";
  const b = read(m);
  assert.equal(b.drivers[0].revenueCheck, "unknown");
  assert.equal(b.drivers[1].mismatch, 10500);
});
test("blank days and same name on another truck survive history", () => {
  const m = structuredClone(sample);
  m[7][1] = m[4][1];
  for (const row of m.slice(4)) row[10] = "";
  const b = read(m),
    r = grossBoardToRecords(b),
    again = grossBoardFromRecords(r.headers, r.rows, meta)!;
  assert.equal(again.drivers.length, 5);
  assert.equal(again.dates.length, 7);
});
