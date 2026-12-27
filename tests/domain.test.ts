import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, D, next, route } from "../server/domain.js";
const input = route.parse({
  origin: "Pune",
  originPostal: "411001",
  country: "in",
  postal: "440001",
  destination: "Nagpur",
  serviceId: "test",
  length: 40,
  width: 30,
  height: 20,
  weight: 2.1,
});
const rate = {
  id: "sample",
  base: new D(80),
  fee: new D("10.25"),
  extra: new D("30.10"),
  divisor: new D(5000),
  step: new D(".5"),
};
test("tariff rounds dimensional weight up and preserves decimal charges", () => {
  const p = calculate(input, rate);
  assert.equal(p.chargeable, "5");
  assert.equal(p.total, "361.15");
  assert.equal(p.volumetric, "4.800");
});
test("actual weight wins at an exact increment", () =>
  assert.equal(calculate({ ...input, weight: 6 }, rate).chargeable, "6"));
test("terminal shipments cannot dispatch again", () => {
  for (const status of ["DELIVERED", "CANCELLED", "RETURNED"] as const)
    assert.deepEqual(next[status], []);
});
