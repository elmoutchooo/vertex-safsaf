import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import test from "node:test";

test("build emits the public and administration application", async () => {
  await access(new URL("../dist/server/index.js", import.meta.url));
  await access(new URL("../dist/client/altarys-favicon.png", import.meta.url));
  const assetsUrl = new URL("../dist/client/assets/", import.meta.url);
  const assetNames = (await readdir(assetsUrl)).filter((name) => name.endsWith(".js"));
  const source = (await Promise.all(assetNames.map((name) => readFile(new URL(name, assetsUrl), "utf8")))).join("\n");
  assert.match(source, /ALTARYS GROUP/i);
  assert.match(source, /Edit \/ Replace image/i);
  assert.match(source, /3D model saved/i);
  assert.match(source, /INTERACTIVE SELECTION/i);
  assert.match(source, /Book a private visit/i);
});
