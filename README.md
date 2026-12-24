# Runfilm

**Did your coding agent edit anything after its last test?**

[Open the player](https://jsksjosk199-lang.github.io/runfilm/?lang=en) · [Try the 7-call challenge](https://jsksjosk199-lang.github.io/runfilm/challenge.html?lang=en) · [Watch the 26-second demo](https://jsksjosk199-lang.github.io/runfilm/demo/?lang=en) · [中文](README.zh-CN.md) · [Get the offline ZIP](https://github.com/jsksjosk199-lang/runfilm/releases/latest)

Runfilm turns Codex or Claude Code JSONL into a playable record of tool calls. Jump between edits and tests, then share the sequence without giving anyone your prompt, source code or paths. Runs in a browser with no sign-in or build.

[![Runfilm demo, jumping to a test and sharing a sequence of tool calls](docs/runfilm-en.gif)](https://jsksjosk199-lang.github.io/runfilm/?lang=en)

### Same counts, different review questions

Each synthetic run has three inspections, three edits and a test. **Which one needs a closer look?** Click either line to replay it.

| Seven actions in order | Edits after the last test call |
| --- | --- |
| [Inspect → Inspect → Edit → Test → Inspect → Edit → Edit](https://jsksjosk199-lang.github.io/runfilm/?lang=en#d1=0013011) | 2 |
| [Inspect → Inspect → Edit → Edit → Inspect → Edit → Test](https://jsksjosk199-lang.github.io/runfilm/?lang=en#d1=0011013) | 0 |

A test invocation cannot tell you what was covered or whether it passed. Review the actual diff and test output before making a decision.

## Try it in a minute

1. Press **Play** on the included example. Click **Next test** to see where the agent switched from editing to verification.
2. Drop a single JSONL session into the page. No server, account or API key is required. For sensitive logs, unzip a release, disconnect and open `index.html` locally.
3. Check **First test** and **Edits after last test**. Click a category to jump to its next occurrence. Try the [guided tour](https://jsksjosk199-lang.github.io/runfilm/tour.html).

| Share format | What someone else gets |
| --- | --- |
| Share link | An ordered list of category digits, up to 1,800 calls. No timing. The page decodes the URL fragment locally. |
| PR Markdown | Under **Share link**, choose **PR Markdown** to preview the replay link and test summary. Copy it and paste it into a review yourself. |
| SVG | A static activity strip ready to drop into a README. |
| PNG | A poster of the current frame and totals. |
| HTML | A single-file interactive replay. Open it offline with a browser. |

The link is readable. **Anyone who sees it can recover the pattern**, including from history or chat. A copied link opens the public GitHub Pages viewer. For confidential work, keep the files offline. Links and PR notes omit timings. SVG, PNG and HTML can include relative timing.

| Source | Common location | Recognized records |
|---|---|---|
| Codex | `~/.codex/sessions/` | Rollout `response_item` calls and select `item.completed` events from JSON streams |
| Claude Code | `~/.claude/projects/` | Assistant `tool_use` and `server_tool_use` blocks |

On Windows, `~` means your user folder. Custom configurations can move those directories. Use [this synthetic fixture](examples/session.jsonl) if you have no logs.

## Put a session in your README

Run these commands from the repository root in a UTF-8 shell with Node.js 22 or newer. No package installation is needed. Try the synthetic sample before using your own session file locally.

```sh
node cli.cjs examples/session.jsonl --markdown > review.md
node cli.cjs examples/session.jsonl --markdown --zh > review-zh.md
node cli.cjs examples/session.jsonl --svg > activity.svg
node cli.cjs examples/session.jsonl > activity.runfilm.json
```

Paste the Markdown into a pull request after reviewing it. It includes a short summary, a replay link with the category order only, and a reminder that test calls cannot establish results. Add `--zh` for Chinese. Above 1,800 calls the Markdown command exits with an error and emits no partial review. Open the file in Runfilm to export a full HTML replay.

![Static activity strip rendered from the synthetic fixture](docs/strip.svg)

Embed the SVG with `![Agent activity](activity.svg)`, or open the JSON in Runfilm. The 48-call fixture above is independent of the 144-call player demo.

## What gets out

The two fields in each timed event are **whole seconds since the first timed call** and **an integer category**. For example, `{"runfilm":1,"events":[[0,0],[9,1],[31,3]]}` means inspect, edit, test. The seven categories are Inspect, Edit, Run, Test, Web, Agent and Other, numbered from zero.

The parser reads the selected file into memory. It can inspect a command prefix to classify a call. It never runs commands. The export rebuilds the data from numbers, discarding tool names, file names, paths, prompts, responses and absolute timestamps. No analytics, external fonts, cloud storage or background scanner. A public web host can still log page requests. Timing and patterns can be identifiable. Never attach a raw session to an issue.

## Reading the dial

- Clockwise order follows the file. A longer stroke reflects a longer gap before that call, on a capped log scale. Playback steps evenly through calls.
- The span includes breaks. Missing or backward times reuse the previous offset. The player shows an em dash for a sequence with no measurable time span, including links. Stable call IDs are deduplicated within a file.
- Categories use tool names and simple command prefixes. Unrecognized tools land in Other. A test call does not prove the test passed. This view cannot reconstruct edits, results, cost or productivity.
- The dial samples above 360 actions, the SVG above 180. The slider and totals include all accepted events. Limits are 64 MiB and 20,000 tool calls.

## Tests in a subdirectory

An agent edits a file, requests `cd packages/web && npm test`, then edits twice. [Replay these four calls](https://jsksjosk199-lang.github.io/runfilm/?lang=en#d1=1311) or drop [the synthetic log](examples/workspace.jsonl) into the player. The review should show **one test call and two edits after it**.

Check the example from the repository root with Node.js 22 or newer. This runs three parser tests using invented log records. It never executes the commands in the records.

```sh
node --test test/workspace.test.cjs
```

The parser recognizes a single literal `cd path &&` before a runner, plus `npm --prefix`, `pnpm -C`, `pnpm --dir` and `yarn --cwd`. A directory change may fail before the runner starts. Arbitrary command chains and expanded paths can go undetected. Check the actual log for results.

## Develop

Run `node --test`. Open `index.html` directly to test the UI. Contributions for new log formats should include a minimal invented fixture and verify that source text disappears from the output. The [interactive tour](tour.html) was made with [Tapspool](https://github.com/jsksjosk199-lang/tapspool).

Found a misclassified command? [Report a synthetic example](https://github.com/jsksjosk199-lang/runfilm/issues/new/choose). If you found Runfilm useful, a star helps other developers discover it.

MIT. Independent project, unaffiliated with the providers of the log formats.
