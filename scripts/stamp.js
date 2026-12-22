#!/usr/bin/env node
/* Gives sw.js a version made from the contents of the app files, so that installed apps notice updates.
   node scripts/stamp.js           update the version
   node scripts/stamp.js --check   only report whether it is up to date */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const root = path.join(__dirname, "../app");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const files = [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const line = /const VERSION = "([^"]*)";/;
const hash = crypto.createHash("sha256").update(sw.replace(line, ""));
for (const f of files) { hash.update("\0" + f + "\0").update(fs.readFileSync(path.join(root, f))); }
const version = hash.digest("hex").slice(0, 12), current = sw.match(line)[1];
module.exports = { files, version, current };
if (require.main === module) {
  if (current === version) { console.log("Up to date: " + version); }
  else if (process.argv[2] === "--check") { console.error("sw.js is out of date. Run: node scripts/stamp.js"); process.exit(1); }
  else { fs.writeFileSync(path.join(root, "sw.js"), sw.replace(line, `const VERSION = "${version}";`)); console.log("New version: " + version); }
}
