# Runfilm

**Share what your coding agent did. Keep the conversation on your machine.**

[Open Runfilm](https://jsksjosk199-lang.github.io/runfilm/?lang=en) · [Click through the demo](https://jsksjosk199-lang.github.io/runfilm/tour.html) · [中文](README.zh-CN.md) · [Download for offline use](https://github.com/jsksjosk199-lang/runfilm/releases/latest)

A browser player for Codex and Claude Code tool calls. Each stroke is an action. Click the dial, jump between test runs, or give a teammate an interactive HTML replay without the original transcript.

[![Runfilm playing a synthetic session with 144 tool calls](docs/preview.png)](https://jsksjosk199-lang.github.io/runfilm/)

## Try it in a minute

1. Press **Play** on the included example. Click **Next test** to see where the agent switched from editing to verification.
2. Drop a single JSONL session into the page. No server, account or API key is required. For sensitive logs, unzip a release, disconnect and open `index.html` locally.
3. **Save PNG** captures a frame. **Export replay** saves one HTML file with its own player. Review it before sending.

| Source | Common location | Recognized records |
|---|---|---|
| Codex | `~/.codex/sessions/` | Rollout `response_item` calls and select `item.completed` events from JSON streams |
| Claude Code | `~/.claude/projects/` | Assistant `tool_use` and `server_tool_use` blocks |

On Windows, `~` means your user folder. Custom configurations can move those directories. Use [this synthetic fixture](examples/session.jsonl) if you have no logs.

## Put a session in your README

The optional CLI uses Node.js 22+ and has no packages to install. From the repository root, use a UTF-8 shell to write a script-free SVG. Replace the example path with a session file only on your own machine.

```sh
node cli.cjs examples/session.jsonl --svg > activity.svg
node cli.cjs examples/session.jsonl > activity.runfilm.json
```

![Static activity strip rendered from the synthetic fixture](docs/strip.svg)

Embed the SVG with `![Agent activity](activity.svg)`, or open the JSON in Runfilm. The 48-call fixture above is independent of the 144-call player demo.

## What gets out

The two fields in each event are **whole seconds since the first timed call** and **an integer category**. For example, `{"runfilm":1,"events":[[0,0],[9,1],[31,3]]}` means inspect, edit, test. The seven categories are Inspect, Edit, Run, Test, Web, Agent and Other, numbered from zero.

The parser reads the selected file into memory. It can inspect a command prefix to classify a call. It never runs commands. The export rebuilds the data from numbers, discarding tool names, file names, paths, prompts, responses and absolute timestamps. No analytics, external fonts, cloud storage or background scanner. A public web host can still log page requests. Timing and patterns can be identifiable. Never attach a raw session to an issue.

## Reading the dial

- Clockwise order follows the file. A longer stroke reflects a longer gap before that call, on a capped log scale. Playback steps evenly through calls.
- The span includes breaks. Missing or backward times reuse the previous offset. A stream without timestamps shows a zero span. Stable call IDs are deduplicated within a file.
- Categories use tool names and simple command prefixes. Unrecognized tools land in Other. A test call does not prove the test passed. This view cannot reconstruct edits, results, cost or productivity.
- The dial samples above 360 actions, the SVG above 180. The slider and totals include all accepted events. Limits are 64 MiB and 20,000 tool calls.

## Develop

Run `node --test`. Open `index.html` directly to test the UI. Contributions for new log formats should include a minimal invented fixture and verify that source text disappears from the output. The [interactive tour](tour.html) was made with [Tapspool](https://github.com/jsksjosk199-lang/tapspool).

MIT. Independent project, unaffiliated with the providers of the log formats.
