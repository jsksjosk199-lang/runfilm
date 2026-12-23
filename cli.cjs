#!/usr/bin/env node
// Run explicitly against one file. Stdout contains only normalized JSON or a static SVG.
'use strict';
const fs = require('node:fs');
const {parse,BYTES} = require('./parse.js');
const svg=process.argv.length===4 && process.argv[3]==="--svg";
if (process.argv.length !== 3 && !svg) {
  console.error('Usage: node cli.cjs session.jsonl [--svg]');
  process.exitCode = 2;
} else {
  try {
    const file = process.argv[2], st = fs.statSync(file);
    if (!st.isFile() || st.size > BYTES) throw Error();
    const {data,skipped,duplicates,untimed} = parse(fs.readFileSync(file,'utf8'));
    console.error(data.events.length+' actions, '+skipped+' malformed lines, '+duplicates+' duplicates, '+untimed+' missing or invalid times');
    process.stdout.write(svg ? require('./strip.cjs')(data) : JSON.stringify(data)+'\n');
  } catch {
    console.error('Cannot read a supported session. Limit: 64 MiB and 20,000 actions.');
    process.exitCode = 1;
  }
}
