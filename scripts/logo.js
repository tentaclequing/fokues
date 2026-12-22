#!/usr/bin/env node
/* Puts one of the logos into the app: node scripts/logo.js <logo> [tab symbol], for example 4, 12 or "4 10". */
"use strict";
const fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
const [word, tab = { 4: "4", 12: "10" }[word]] = process.argv.slice(2);
const file = (kind, n) => path.join(root, "logos", `${kind}-${n}.svg`), pages = ["index.html", "privacy.html", "de/privacy/index.html"].map(f => path.join(root, "app", f));
if (!word || !/^\d+$/.test(word) || !/^\d+$/.test(tab) || !fs.existsSync(file("word", word)) || !fs.existsSync(file("tab", tab))) {
  console.error("Choose from: " + fs.readdirSync(path.join(root, "logos")).join(", ")); process.exit(1);
}
const old = /<svg class="logo"[\s\S]*?<\/svg>/;
if (!pages.every(p => old.test(fs.readFileSync(p, "utf8")))) { console.error("No logo found. Nothing was changed."); process.exit(1); }
for (const p of pages) { fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(old, () => fs.readFileSync(file("word", word), "utf8").trim())); }
fs.copyFileSync(file("tab", tab), path.join(root, "app/icons/favicon.svg"));
console.log(`Logo ${word}, tab symbol ${tab}`);
require("child_process").execFileSync(process.execPath, [path.join(__dirname, "stamp.js")], { stdio: "inherit" });
