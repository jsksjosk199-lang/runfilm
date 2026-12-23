#!/usr/bin/env node
// One explicit input file. Only the requested artifact goes to stdout.
'use strict';
const fs = require('node:fs');
const {parse,BYTES} = require('./parse.js');
const [file, ...flags] = process.argv.slice(2);
const svg = flags.length === 1 && flags[0] === '--svg';
const zh = flags.length === 2 && flags[1] === '--zh';
const markdown = flags[0] === '--markdown' && (flags.length === 1 || zh);
if (!file || ['--svg', '--markdown', '--zh'].includes(file) || (flags.length && !svg && !markdown)) {
  console.error('Usage: node cli.cjs <file> [--svg | --markdown [--zh]]');
  process.exitCode = 2;
} else {
  try {
    const st = fs.statSync(file);
    if (!st.isFile() || st.size > BYTES) throw Error();
    const {data,skipped,duplicates,untimed} = parse(fs.readFileSync(file,'utf8'));
    if (markdown) {
      const review = require('./sequence.js').markdown(data, {zh, demo: false});
      if (review === null) {
        console.error(zh ? '超过 1,800 次调用。请用播放器导出 HTML 回放。'
          : 'More than 1,800 calls. Export an HTML replay from the player instead.');
        process.exitCode = 1;
      } else {
        process.stdout.write(review + '\n');
      }
    } else {
      console.error(data.events.length+' actions, '+skipped+' malformed lines, '+duplicates+' duplicates, '+untimed+' missing or invalid times');
      process.stdout.write(svg ? require('./strip.cjs')(data) : JSON.stringify(data)+'\n');
    }
  } catch {
    console.error('Cannot read a supported session. Limit: 64 MiB and 20,000 actions.');
    process.exitCode = 1;
  }
}
