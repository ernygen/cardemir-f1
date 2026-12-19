import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHash, formatHash } from "../urlState.js";

const RANGE = { min: 1950, max: 2026 };

test("url: round trip", () => {
  const st = { season: "2008", tab: "pg", mode: "pgc", round: "18", driver: "", scoring: "official" };
  assert.deepEqual(parseHash(formatHash(st), RANGE), st);
});

test("url: default view formats to empty hash", () => {
  assert.equal(formatHash(parseHash("", RANGE)), "");
});

test("url: bad values fall back", () => {
  const st = parseHash("#s=1890&t=foo&m=zzz&sc=nope", RANGE);
  assert.equal(st.season, "2026");
  assert.equal(st.tab, "drivers");
  assert.equal(st.mode, "pg");
  assert.equal(st.scoring, "official");
});

test("url: #admin parses as defaults", () => {
  assert.equal(parseHash("#admin", RANGE).tab, "drivers");
});
