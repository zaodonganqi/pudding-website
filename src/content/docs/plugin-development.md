---
title: 插件开发
description: 从插件目录、清单和 SKILL.md 开始，在 Pudding 导入并启用插件，接入本地 HTTP 工具或 MCP 服务。
---

# 插件开发

每个插件是一个独立文件夹，核心由插件清单和可选的技能/工具组成。下面以一个会议助手为例，先跑通目录导入和 `SKILL.md` 技能，再接入本地 HTTP 工具与 MCP。

::: tip 版本说明
以下示例使用 Pudding 0.3.0 支持的版本 1 清单。使用支持新版清单的构建时，可参考文末的[接入 MCP 或新版清单](#接入-mcp-或新版清单)。
:::

## 1. 基本项目配置 {#创建插件目录}

按下面的结构建好目录，清单和技能文件统一用 `UTF-8` 编码：

```text
meeting-notes/
├─ .pudding-plugin/
│  └─ plugin.json
└─ skills/
   └─ meeting-notes/
      └─ SKILL.md
```

### 1.1 填写清单 {#填写清单}

在 `.pudding-plugin/plugin.json` 中填写标识、名称、版本和技能目录。**后续更新插件时请保留同一个 `id`**：

```json
{
  "schemaVersion": 1,
  "id": "meeting-notes",
  "name": "会议助手",
  "version": "1.0.0",
  "description": "把会议记录整理成可跟进的待办。",
  "skills": ["./skills"]
}
```

- `name` 显示在插件列表里，`id` 用于识别安装和覆盖更新。
- `skills` 指向存放技能的目录，下面可以放多个技能文件夹，每个技能一个目录。

### 1.2 编写技能 {#编写技能}

在 `skills/meeting-notes/SKILL.md` 中声明适用场景和具体执行步骤。`description` 决定模型什么时候选用它，正文写清楚要输出什么格式：

```markdown
---
name: meeting-notes
displayName: 会议待办
description: 当用户要求从会议记录提取待办、负责人或截止时间时使用。
---

# 整理会议待办

1. 从用户提供的记录中找出已经明确的行动项。
2. 给每项记录负责人、事项和截止时间。原文没有的信息标记为「待确认」。
3. 以「会后行动表」为标题，用表格输出待办。
```

## 2. 导入并验证 {#导入并验证}

1. 在 Pudding 依次打开`工具与扩展 → 插件 → 导入插件`，选择外层 `meeting-notes` 文件夹，然后在插件列表打开`会议助手`开关。
2. 在对话里发一段包含人员和事项的会议记录让它整理，确认回复按 `SKILL.md` 输出了「会后行动表」，且没有擅自编造原文未写的截止时间。

更新已导入的插件时，先停用旧版，再导入同 `id` 的新版目录并重新启用。

## 3. 给插件添加工具 {#给插件添加工具}

需要让模型读取外部数据或触发本机操作时，可以写一个接口再登记到插件清单。下面以查询会议短语的本地 HTTP 接口为例。

### 3.1 编写 HTTP 接口 {#写一个本机接口}

在 `meeting-notes` 目录下新建 `server.mjs`，监听本机 `4381` 端口：

- **参数** `key`：短语名称，支持 `greeting` 或 `closing`。
- **返回值**：成功时返回带 `text` 字段的 JSON；参数无效返回 HTTP 400。

```js
import { createServer } from "node:http";

const phrases = {
  greeting: "大家好，会议现在开始。",
  closing: "请在会后更新各自负责的行动项。",
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1:4381");
  if (request.method !== "GET" || url.pathname !== "/phrase") {
    response.writeHead(404).end();
    return;
  }

  const key = url.searchParams.get("key");
  const text = Object.hasOwn(phrases, key) ? phrases[key] : undefined;
  const result = text ? { text } : { error: "短语名称无效" };
  response.writeHead(text ? 200 : 400, {
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(result));
}).listen(4381, "127.0.0.1");
```

确保本机装有 Node.js，在插件目录打开终端运行服务，调试期间保持终端开启：

```powershell
node server.mjs
```

### 3.2 登记工具 {#登记工具}

在 `plugin.json` 顶层补充 `httpTools`（保留原有的 `id`、`version`、`skills` 等字段）：

```json
{
  "httpTools": [
    {
      "name": "lookup_phrase",
      "description": "根据名称查询一条会议短语。",
      "method": "GET",
      "url": "http://127.0.0.1:4381/phrase",
      "inputSchema": {
        "type": "object",
        "properties": {
          "key": {
            "type": "string",
            "enum": ["greeting", "closing"]
          }
        },
        "required": ["key"],
        "additionalProperties": false
      },
      "outputSchema": {
        "type": "object",
        "properties": {
          "text": { "type": "string" }
        },
        "required": ["text"]
      },
      "execution": {
        "effect": "readOnly",
        "concurrencySafe": true
      }
    }
  ]
}
```

保存后停用旧插件，重新导入目录并启用。在对话里让它调用会议助手查询 `closing` 短语，展开回复旁的`用时`，即可看到实际传参是否为 `key=closing` 以及接口返回值。

::: tip 按实际影响声明工具权限
示例只读取固定数据，所以可以标为 `readOnly` 和 `concurrencySafe`。涉及写文件、改配置或发起任务的接口，务必按写入操作声明，让宿主走对应的审批流程。
:::

## 接入 MCP 或新版清单

已有 MCP 服务时，可以在版本 1 清单中配置 `mcpServers`，服务需实现标准的工具发现和调用接口。通过 stdio 接入时，协议消息走标准输出（stdout），日志写到标准错误（stderr）。字段细节见 [0.3.0 插件格式与 MCP 配置](https://github.com/Pudding-Player/Pudding/blob/v0.3.0/docs/extensions.md#plugin-%E6%B8%85%E5%8D%95)。

支持版本 2 清单的构建可以改用 `.pudding-plugin/manifest.json`，并通过 `entry.run` 指定入口：

| `entry.run` | 接入方式 |
| --- | --- |
| `./my-plugin.exe` | 运行插件目录内的可执行文件，通过 stdio 接入 MCP。 |
| `my-mcp-server` | 从系统 PATH 启动 MCP 程序，可通过 `entry.args` 传参。 |
| `http://127.0.0.1:4382/mcp` | 连接使用 Streamable HTTP 的 MCP 服务。 |
| `./my_plugin.dll` | 加载与 Pudding 架构一致的 Windows DLL，入口为 `pudding_plugin_v1`。 |

仍需兼容 0.3.0 时沿用版本 1 清单；原生 DLL 与传输协议的具体字段以对应版本的扩展文档为准。
