import { test } from "node:test";
import assert from "node:assert/strict";
import { movingTowardSubmenu } from "./pointer-intent";
const box = { left: 200, right: 400, top: 0, bottom: 300 };
test("keeps diagonal travel into a submenu while switching immediately on reversal or vertical browsing", () => {
  assert.equal(movingTowardSubmenu({x:100,y:40},{x:140,y:90},box),true);
  assert.equal(movingTowardSubmenu({x:100,y:40},{x:95,y:80},box),false);
  assert.equal(movingTowardSubmenu({x:100,y:40},{x:100,y:90},box),false);
  assert.equal(movingTowardSubmenu({x:100,y:40},{x:110,y:250},box),false);
  assert.equal(movingTowardSubmenu({x:450,y:100},{x:420,y:120},box),true);
  assert.equal(movingTowardSubmenu({x:220,y:100},{x:250,y:110},box),false);
});
