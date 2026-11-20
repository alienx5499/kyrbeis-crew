// README, licence and icon (C8).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.join(import.meta.dirname, "..");
const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");

test("the README says what it does and does not do, honestly", () => {
  assert.match(readme, /does not prevent tampering/);
  assert.match(readme, /read-only/);
  assert.match(readme, /needs no write token/);
  assert.match(readme, /cannot be changed without being detected/);
  assert.doesNotMatch(readme, /\u2014/, "no em dashes");
});

test("the README gives the install steps, the schedule and its cost", () => {
  assert.match(readme, /scripts\/install\.sh/);
  assert.match(readme, /\/api\/apps\/install/);
  assert.match(readme, /\/api\/apps\/kyrbeis-crew\/enable/);
  assert.match(readme, /KYRBEIS_API_URL/);
  assert.match(readme, /21600/);
  assert.match(readme, /3600/);
  assert.match(readme, /model credits/);
  assert.match(readme, /finding hash/);
});

test("the README shows both status page screenshots and says how Kiro was used", () => {
  assert.equal((readme.match(/!\[Night Auditor status page/g) ?? []).length, 2);
  assert.match(readme, /## How Kiro was used/);
});

test("the licence is MIT and the icon is a 256 px square PNG", () => {
  assert.match(fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8"), /MIT License/);
  const png = fs.readFileSync(path.join(ROOT, "assets/icon.png"));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(png.readUInt32BE(16), 256);
  assert.equal(png.readUInt32BE(20), 256);
});
