# Runfilm · AI 编程回放

**给队友看 AI 怎么干活，原始聊天留在自己电脑上。**

[打开中文体验](https://jsksjosk199-lang.github.io/runfilm/?lang=zh) · [四步交互教程](https://jsksjosk199-lang.github.io/runfilm/tour-zh.html) · [下载离线版](https://github.com/jsksjosk199-lang/runfilm/releases/latest) · [English](README.md)

[![144 次工具调用的合成回放示例](docs/preview.png)](https://jsksjosk199-lang.github.io/runfilm/?lang=zh)

## 第一次用

1. 先播放示例。圆盘从正上方顺时针排列，颜色表示操作类别，线越长，距上次操作间隔越久。点「下次测试」就能跳过去。
2. 拖入单个会话文件。Codex 常见位置为 `~/.codex/sessions/`，Claude Code 常见位置为 `~/.claude/projects/`。Windows 的 `~` 指用户目录。也可以试试[合成数据](examples/session.jsonl)。
3. 保存当前画面的 PNG，或导出可拖动的单文件 HTML 回放。敏感会话建议先下载项目，断网后双击 `index.html`。

## 分享给开源社区

装有 Node.js 22 或更高版本的电脑可以直接在仓库根目录运行下面两条命令。使用 UTF-8 终端，输出的 SVG 可嵌入项目文档，JSON 可重新拖入 Runfilm。

```sh
node cli.cjs examples/session.jsonl --svg > activity.svg
node cli.cjs examples/session.jsonl > activity.runfilm.json
```

![由 48 次合成调用生成的静态图](docs/strip.svg)

## 数据和局限

- 只读取所选文件。支持 Codex 的 response_item 工具调用、部分 item.completed 事件和 Claude Code 助手消息中的 tool_use、server_tool_use。每个文件最多 64 MiB、2 万次调用。
- 导出数据的每条记录只有相对秒数和分类编号。查看、编辑、执行、测试、联网、子代理、其他依次为 0 到 6。不会写入路径、命令、聊天、工具原名或绝对日期。网页托管方仍可能记录页面访问。操作规律可能暴露工作特征，请在分享前检查，切勿在 Issue 中上传原始日志。
- 相同调用 ID 去重，时间缺失或倒退时沿用上一条，全部缺失则显示 00:00。回放按事件等间隔播放，时长包含空闲时间。圆盘超过 360 次、SVG 超过 180 次时抽样，统计和进度条保留全部有效操作。
- 按工具名和常用命令开头推测类别，不执行命令。测试调用不能证明测试通过。无法从中还原代码改动，也不能用来衡量效率或费用。

运行 `node --test` 可测试解析和导出。新增格式请附虚构的最小样本。[交互教程](tour-zh.html)使用 [Tapspool](https://github.com/jsksjosk199-lang/tapspool) 制作。采用 MIT 许可。
