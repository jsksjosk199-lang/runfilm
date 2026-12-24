# Runfilm · AI 编程回放

**AI 跑完最后一次测试，又改了几次代码？**

[打开中文体验](https://jsksjosk199-lang.github.io/runfilm/?lang=zh) · [七步小挑战](https://jsksjosk199-lang.github.io/runfilm/challenge.html?lang=zh) · [观看 26 秒演示](https://jsksjosk199-lang.github.io/runfilm/demo/?lang=zh) · [下载离线版](https://github.com/jsksjosk199-lang/runfilm/releases/latest) · [English](README.md)

Runfilm 把 Codex 和 Claude Code 日志里的工具调用画成一个可以播放的圆盘。点一下就能跳到下一次编辑或测试。分享操作顺序时，对话、命令和路径都留在自己的电脑上。

[![合成会话的回放、跳转与分享演示](docs/runfilm-zh.gif)](https://jsksjosk199-lang.github.io/runfilm/?lang=zh)

## 两次操作次数一样，哪一次要再看一眼？

下面两段虚构会话都查看了 3 次、编辑了 3 次、调用了 1 次测试。点开任意一行试试。

| 七步操作 | 最后一次测试后的编辑 |
| --- | --- |
| [查看 → 查看 → 编辑 → 测试 → 查看 → 编辑 → 编辑](https://jsksjosk199-lang.github.io/runfilm/?lang=zh#d1=0013011) | 2 次 |
| [查看 → 查看 → 编辑 → 编辑 → 查看 → 编辑 → 测试](https://jsksjosk199-lang.github.io/runfilm/?lang=zh#d1=0011013) | 0 次 |

这里统计的是识别到的工具调用。是否通过、覆盖了哪些逻辑、编辑是否实际生效，都需要看原始结果和代码差异。

## 第一次用

1. 先播放示例。圆盘从正上方顺时针排列，颜色表示操作类别，线越长，距上次操作间隔越久。点「下次测试」就能跳过去。
2. 拖入单个会话文件。Codex 常见位置为 `~/.codex/sessions/`，Claude Code 常见位置为 `~/.claude/projects/`。Windows 的 `~` 指用户目录。也可以试试[合成数据](examples/session.jsonl)。
3. 点右侧分类可以跳转到下一次对应操作。也可以先看[四步交互教程](https://jsksjosk199-lang.github.io/runfilm/tour-zh.html)。
4. 点击「分享链接」，复制仅含分类顺序的链接。也可以选「PR 摘要」，预览后点击「复制 Markdown」，自行粘贴到代码评审中。两种方式最多支持 1,800 次操作。超出后可以导出单文件 HTML。静态图支持 PNG 海报与 SVG 操作条。

链接的井号后是一串可读的类别数字，不含时间。任何拿到链接的人都能还原操作顺序，浏览记录和聊天里也可能保留它。打开链接会访问公开页面。分享前请确认操作规律可以公开。文件导出会保留已有的相对时间。敏感会话建议先下载压缩包，解压后断网打开 index.html。

## 分享给开源社区

使用 Node.js 22 或更高版本，在仓库根目录打开 UTF-8 终端，无需安装依赖。可以先用下面的合成样本试跑。

```sh
node cli.cjs examples/session.jsonl --markdown --zh > review-zh.md
node cli.cjs examples/session.jsonl --markdown > review.md
node cli.cjs examples/session.jsonl --svg > activity.svg
node cli.cjs examples/session.jsonl > activity.runfilm.json
```

检查生成的 Markdown 后，可以把它贴进拉取请求。内容包括调用概况、只含分类顺序的回放链接，以及无法据此确认测试结果的提醒。加 `--zh` 输出中文，默认输出英文。超过 1,800 次调用时，Markdown 命令会报错退出，不会输出截断的摘要。可在播放器中导出完整 HTML 回放。SVG 可嵌入项目文档，JSON 可重新拖入 Runfilm。

![由 48 次合成调用生成的静态图](docs/strip.svg)

## 在子目录里跑测试

智能体先编辑一次，接着调用 `cd packages/web && npm test`，随后又编辑两次。[回放这四步](https://jsksjosk199-lang.github.io/runfilm/?lang=zh#d1=1311)，也可以把[虚构日志](examples/workspace.jsonl)拖进播放器。摘要应显示 **1 次测试调用，之后又有 2 次编辑**。

用 Node.js 22 或更高版本在仓库根目录运行下面的命令。三项测试只检查解析结果，不会执行日志里的命令。

```sh
node --test test/workspace.test.cjs
```

支持在测试命令前写一次 `cd 目录 &&`，也能识别 `npm --prefix`、`pnpm -C`、`pnpm --dir` 和 `yarn --cwd`。切换目录失败时，测试可能根本没启动。多段命令和带变量的路径仍可能漏判，运行结果请查原始记录。

## 数据和局限

- 只读取所选文件。支持 Codex 的 response_item 工具调用、部分 item.completed 事件和 Claude Code 助手消息中的 tool_use、server_tool_use。每个文件最多 64 MiB、2 万次调用。
- 导出数据的每条记录只有相对秒数和分类编号。查看、编辑、执行、测试、联网、子代理、其他依次为 0 到 6。不会写入路径、命令、聊天、工具原名或绝对日期。网页托管方仍可能记录页面访问。操作规律可能暴露工作特征，请在分享前检查，切勿在 Issue 中上传原始日志。
- 相同调用 ID 去重，时间缺失或倒退时沿用上一条，没有可用时间跨度或只分享顺序时显示横线。回放按事件等间隔播放，时长包含空闲时间。圆盘超过 360 次、SVG 超过 180 次时抽样，统计和进度条保留全部有效操作。
- 按工具名和常用命令开头推测类别，不执行命令。测试调用不能证明测试通过。无法从中还原代码改动，也不能用来衡量效率或费用。

运行 `node --test` 可测试解析和导出。新增格式请附虚构的最小样本。[交互教程](tour-zh.html)使用 [Tapspool](https://github.com/jsksjosk199-lang/tapspool) 制作。采用 MIT 许可。


分类有误时，欢迎[提交一个虚构的最小样例](https://github.com/jsksjosk199-lang/runfilm/issues/new/choose)。如果它帮你发现了值得复查的改动，欢迎点个 Star。
