---
title: 插件开发
description: 从插件目录、清单和 SKILL.md 开始，在 Pudding 导入并启用插件，接入本地 HTTP 工具或 MCP 服务。
---

# 插件开发

每个插件都是一个文件夹，内有描述插件的清单。插件可以附带技能，也可以定义 Pudding 能调用的工具。下面以一个会议助手为例，先完成导入，再接入本机接口。

::: tip 版本说明

以下步骤使用 Pudding 0.3.0 支持的版本 1 清单。使用新版构建时，可以在做完示例后看[新版入口](#接入-mcp-或新版清单)。

:::

## 1. 基本项目配置 {#创建插件目录}

先按下面的结构创建目录。清单和技能文件都使用 UTF-8 编码。

```text
meeting-notes/
├─ .pudding-plugin/
│  └─ plugin.json
└─ skills/
   └─ meeting-notes/
      └─ SKILL.md
```

### 1.1 填写清单 {#填写清单}

打开 `.pudding-plugin/plugin.json`，填入插件标识、名称、版本以及技能目录。插件更新时请保留原来的 `id`。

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

- `name` 是插件列表里显示的名称，`id` 是安装和更新时使用的标识。
- `skills` 指向插件目录下的技能目录。可以在该目录下放多个技能，每个技能单独建一个文件夹。

### 1.2 编写技能 {#编写技能}

在 `skills/meeting-notes/SKILL.md` 中填写技能描述和操作步骤。`description` 说明什么情况下使用这个技能，正文写模型要执行的步骤。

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

1. 在 Pudding 依次点击`工具与扩展 → 插件 → 导入插件`。
2. 在弹出的界面选择外层 `meeting-notes` 文件夹。导入后，到插件列表打开`会议助手`的开关。
3. 新建对话，发送「用会议待办技能整理这段记录：小林周四发纪要，小周负责确认下一次会议的时间」。
4. 核对回复里是否出现「会后行动表」，检查没有给小周补上原文里没有的截止时间。

要更新已导入的插件，先停用旧版，再导入同一 ID 的新版目录并启用。

## 3. 给插件添加工具 {#给插件添加工具}

需要让模型查询数据时，可以先写一个接口，再在插件清单里登记。本节以查询会议短语为例。

### 3.1 编写 HTTP 接口 {#写一个本机接口}

在 `meeting-notes` 下新建 `server.mjs`。以下接口监听本机 `4381` 端口。

- **参数** `key` 为短语名称，可填 `greeting` 或 `closing`。
- **返回值** 查询成功时返回包含 `text` 的 JSON 对象。名称无效时返回 HTTP 400。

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

运行前请确保本机装有 Node.js 和 pnpm。在插件目录打开终端，运行下面的命令。调试期间保留这个终端。

```powershell
pnpm exec node server.mjs
```

### 3.2 登记工具 {#登记工具}

在清单的顶层加上 `httpTools`，保留原有的 `id`、`version` 和 `skills`。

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

保存后，先停用旧插件，再导入并启用改好的目录。让 Pudding「调用会议助手的工具查询 closing 短语」。点击对话里的`用时`，核对查询参数是不是 `key=closing`，以及接口返回的短语。

::: tip 按操作的实际效果声明工具
示例只读取固定数据，所以可以声明 `readOnly` 和 `concurrencySafe`。会写入文件、修改配置或发起任务的接口，按写入操作声明，让宿主按相应的审批规则执行。
:::

## 接入 MCP 或新版清单

已有 MCP 服务时，可以在版本 1 清单中使用 `mcpServers`。服务需要实现 MCP 的工具发现和调用接口。通过 stdio 接入时，协议消息走标准输出，日志写到标准错误。 [0.3.0 插件格式与 MCP 配置](https://github.com/Pudding-Player/Pudding/blob/v0.3.0/docs/extensions.md#plugin-%E6%B8%85%E5%8D%95)

支持版本 2 清单的构建可以改用 `.pudding-plugin/manifest.json`，并用 `entry.run` 指向运行入口。

| `entry.run` | 接入方式 |
| --- | --- |
| `./my-plugin.exe` | 运行插件目录里的程序，用 stdio 接入 MCP。 |
| `my-mcp-server` | 从系统 PATH 启动 MCP 程序，可在 `entry.args` 传参数。 |
| `http://127.0.0.1:4382/mcp` | 连接使用 Streamable HTTP 的 MCP 服务。 |
| `./my_plugin.dll` | 加载与 Pudding 架构一致的 Windows DLL，入口为 `pudding_plugin_v1`。 |

仍要支持 0.3.0 时，保留版本 1 示例所用的清单。原生 DLL 与传输协议的字段以所使用构建的扩展文档为准。
