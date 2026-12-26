import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the app's name and ID match everywhere Apple looks", () => {
  const cap = JSON.parse(read("capacitor.config.json"));
  const project = read("ios/App/App.xcodeproj/project.pbxproj");
  assert.equal(project.split(`PRODUCT_BUNDLE_IDENTIFIER = ${cap.appId};`).length - 1, 2);
  assert.match(read("ios/App/App/Info.plist"), new RegExp(`<string>${cap.appName}</string>`));
  assert.match(read("lib/brand.ts"), new RegExp(`APP_NAME = "${cap.appName}"`));
});

test("nothing is loaded from another website while the app runs", () => {
  assert.doesNotMatch(read("app/layout.tsx"), /https?:\/\//);
});

test("the privacy file is part of the app and says nothing is collected", () => {
  const project = read("ios/App/App.xcodeproj/project.pbxproj");
  assert.match(project, /PrivacyInfo\.xcprivacy in Resources \*\/,/);
  assert.match(read("ios/App/App/PrivacyInfo.xcprivacy"), /NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
});
