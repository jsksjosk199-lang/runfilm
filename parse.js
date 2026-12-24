/* The public format is a closed set of integer pairs. Keep new source
   adapters upstream of normalize(): never pass through source properties. */
(function (root) {
  'use strict';
  const MAX = 20000, BYTES = 64 * 1024 * 1024;
  const kinds = ['inspect', 'edit', 'shell', 'test', 'web', 'agent', 'other'];
  const aliases = [
    ['read','grep','glob','ls','list_dir','read_file','search','list_files','grep_files','view_image'],
    ['functions.apply_patch','apply_patch','write','edit','multiedit','notebookedit','write_file','edit_file'],
    ['functions.exec','functions.wait','exec','exec_command','bash','shell','powershell','shell_command','terminal','run_command','write_stdin'],
    ['test','run_tests','test_runner'],
    ['webfetch','websearch','web_search','web_search_call','web','web_fetch','browser'],
    ['task','agent','send_message','spawn_agent','send_input','wait_agent','close_agent','resume_agent']
  ];
  // Recognize one literal working directory. Ignore options, shell expansions
  // and redirects. The path is never resolved or included in a replay.
  function directory(path) {
    return !!path && !/^[\s-]|[\s\\]$/u.test(path) && /^[\p{L}\p{N}_.@: /\\-]+$/u.test(path);
  }
  function skipDirectory(args, name) {
    const flag = args[1] || '';
    const key = flag.split('=', 1)[0];
    if (!(name === 'npm' && key === '--prefix' ||
          name === 'pnpm' && (key === '-C' || key === '--dir') ||
          name === 'yarn' && key === '--cwd')) return 1;
    if (key === flag) return directory(args[2]) ? 3 : 1;
    return key !== '-C' && directory(flag.slice(key.length + 1)) ? 2 : 1;
  }
  // Lex only a short prefix. Never evaluate strings or scan arbitrary
  // follow-up commands, output, descriptions or JS for test names.
  function words(source) {
    const list = [];
    if (Array.isArray(source)) {
      for (const part of source.slice(0, 24)) {
        if (typeof part !== 'string') return [];
        list.push(part.slice(0, 4096));
      }
      return list;
    }
    if (typeof source !== 'string') return [];
    let prefix = source.trimStart().slice(0, 4096);
    // Only shell text has operators. An argv element "&&" is ordinary data.
    const cd = /^cd[ \t]+(?:--[ \t]+)?(?:"([^"]+)"|'([^']+)'|([^\s;&|"'<>]+))[ \t]*&&[ \t]*/.exec(prefix);
    if (cd && directory(cd[1] || cd[2] || cd[3])) prefix = prefix.slice(cd[0].length);
    let quote = '', word = '', started = false;
    for (const ch of prefix) {
      if (quote) {
        if (ch === quote) quote = '';
        else word += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch; started = true;
      } else if (/[;&|\r\n]/.test(ch)) {
        break;
      } else if (/\s/.test(ch)) {
        if (started) list.push(word);
        if (list.length >= 24) return list;
        word = ''; started = false;
      } else {
        started = true; word += ch;
      }
    }
    if (started && !quote) list.push(word);
    return list;
  }
  const executable = part => (part || '').split(/[\\/]/).pop().toLowerCase().replace(/\.exe$/, '');
  function commandPrefix(command) {
    let args = words(command);
    // Only unwrap known shells. In particular, python -c and node -e
    // carry source code, not a shell command.
    for (let depth = 0; depth <= 2 && args.length; depth++) {
      if (executable(args[0]) === 'env') args.shift();
      while (/^[a-z_]\w*=/i.test(args[0])) args.shift();
      if (!args.length) break;
      const name = executable(args[0]);
      const unix = /^(?:sh|bash|zsh|dash|fish|ksh)$/.test(name);
      const win = /^(?:pwsh|powershell|cmd)$/.test(name);
      if (!unix && !win) {
        // Preserve argument boundaries: a single "npm test" argument is
        // not equivalent to the executable npm followed by the verb test.
        const start = skipDirectory(args, name);
        return [name,...args.slice(start, start + 4)].map(s => /\s/.test(s) ? '_' : s).join(' ');
      }
      args.shift();
      if (unix) {
        while (/^(?:--noprofile|--norc|-l)$/.test(args[0])) args.shift();
        if (!/^-[il]*c$/.test(args.shift())) return '';
        args = words(args[0]);
      } else {
        const flags = name === 'cmd' ? /^\/[ds]$/i : /^-(?:nologo|noprofile|noninteractive)$/i;
        const run = name === 'cmd' ? /^\/c$/i : /^-(?:c|command)$/i;
        while (flags.test(args[0])) args.shift();
        if (!run.test(args.shift())) return '';
        args = words(args.join(' '));
      }
    }
    return '';
  }
  function classify(name, input) {
    const tool = typeof name === 'string' ? name.toLowerCase().replace(/^collaboration\./, '') : '';
    const idx = aliases.findIndex(list => list.includes(tool) ||
      (tool.startsWith('functions.') && list.includes(tool.slice(10))));
    if (idx !== 2) return idx === -1 ? 6 : idx;
    // A conservative hint for common single commands. No commands are run.
    let args = input;
    if (typeof args === 'string') {
      try { args = JSON.parse(args); } catch { return 2; }
    }
    const s = commandPrefix(args?.cmd ?? args?.command);
    // Match subcommands at token boundaries. Playwright also installs browsers.
    if (/^(?:npx|pnpm exec) playwright test(?:\s|$)/i.test(s)) return 3;
    if (/^(?:pnpm exec vitest run|npx (?:vitest|jest)|node --test|vitest|jest)(?:\s|$)/i.test(s)) return 3;
    if (/^(?:npm|pnpm|yarn|bun) (?:run test:[\w.-]+(?::[\w.-]+)*|(?:run )?(?:test|vitest))(?:\s|$)/i.test(s)) return 3;
    if (/^(?:pytest|(?:uv run )?(?:py|python(?:3(?:\.\d+)?)?) -m (?:pytest|unittest)|uv run pytest|cargo test|go test|dotnet test)(?:\s|$)/i.test(s)) return 3;
    if (/^(?:rg|grep|cat|ls|find|pwd|type|head|tail|get-content|get-childitem|git (?:diff|show|status|log))(?:\s|$)/i.test(s)) return 0;
    return 2;
  }
  function normalize(obj) {
    if (!obj || obj.runfilm !== 1 || !Array.isArray(obj.events) || !obj.events.length || obj.events.length > MAX) throw Error('format');
    let prev = -1;
    const events = obj.events.map((row,i) => {
      if (!Array.isArray(row)) throw Error('format');
      const [sec,k] = row;
      if (!Number.isSafeInteger(sec) || sec < prev || sec > 315360000 || (i === 0 && sec !== 0)
          || !Number.isInteger(k) || k < 0 || k >= kinds.length) throw Error('format');
      prev = sec;
      return [sec,k];
    });
    return {runfilm:1, events};
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > BYTES) throw Error('size');
    text = text.trim();
    if (text.startsWith('{')) {
      try { const doc = JSON.parse(text);
        if (doc?.runfilm === 1) return {data:normalize(doc), skipped:0,duplicates:0,untimed:0};
      } catch (e) { if (e.message === 'format') throw e; }
    }
    const events = [], seen = new Set();
    let first, skipped = 0, duplicates = 0, untimed = 0;
    function record(row,id,name,input) {
      if (typeof id === 'string' && id) {
        if (seen.has(id)) { duplicates++; return; }
        seen.add(id);
      }
      if (events.length >= MAX) throw Error('limit');
      const ts = typeof row.timestamp === 'string' ? Date.parse(row.timestamp) : NaN;
      const prev = events.at(-1)?.[0] || 0;
      let sec = prev;
      if (Number.isFinite(ts)) {
        first ??= ts;
        const raw = Math.floor((ts - first) / 1000);
        if (raw >= prev && raw <= 315360000) sec = raw;
        else untimed++;
      } else untimed++;
      events.push([sec,classify(name,input)]);
    }
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let row;
      try { row = JSON.parse(line); } catch { skipped++; continue; }
      const p = row?.payload;
      if (row?.type === 'response_item' && p) {
        if (['function_call','custom_tool_call','local_shell_call','web_search_call'].includes(p.type)) {
          const name = p.type === 'web_search_call' ? p.type : p.type === 'local_shell_call' ? 'shell' : p.name;
          record(row,p.call_id || p.id,name,p.arguments ?? p.action);
        }
      } else if (row?.type === 'assistant' && Array.isArray(row.message?.content)) {
        for (const block of row.message.content) {
          if (block?.type === 'tool_use' || block?.type === 'server_tool_use') record(row,block.id,block.name,block.input);
        }
      } else if (row?.type === 'item.completed' && row.item) {
        const item = row.item;
        const name = new Map([['command_execution','shell'],['file_change','edit'],['web_search','web'],['mcp_tool_call','other'],['collab_tool_call','agent']]).get(item.type);
        if (name) record(row,item.id,name,item);
      }
    }
    if (!events.length) throw Error('empty');
    return {data:normalize({runfilm:1,events}),skipped,duplicates,untimed};
  }
  const lib = {parse,normalize,kinds,MAX,BYTES};
  if (typeof module !== 'undefined') module.exports = lib;
  else root.Runfilm = lib;
})(globalThis);

