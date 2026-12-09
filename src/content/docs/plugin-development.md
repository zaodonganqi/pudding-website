---
title: 插件开发
description: 声明 entry.run、实现 MCP 工具，导入插件并验证调用。
---

# 插件开发

## 创建插件目录 {#创建插件目录}

本例用 Python 3 实现字符统计工具。请先确认从终端能运行 `python --version`。

```text
text-metrics/
├── .pudding-plugin/
│   └── manifest.json
└── provider.py
```

### 声明入口 {#填写清单}

将以下内容保存到 `text-metrics/.pudding-plugin/manifest.json`。

```json
{
  "schemaVersion": 2,
  "id": "text-metrics",
  "name": "文本统计",
  "version": "1.0.0",
  "description": "统计文本的 Unicode 码点数",
  "entry": {
    "run": "python",
    "args": ["-X", "utf8", "-u", "provider.py"],
    "toolExecution": {
      "count_chars": {
        "effect": "readOnly",
        "verification": "none",
        "modelUsage": "none",
        "unattended": "allowed",
        "deferred": false
      }
    }
  }
}
```

Pudding 在插件目录启动 `python`，把 `args` 中的字符串逐项传给进程。`-X utf8` 确保 Windows 使用 UTF-8 读取协议。`toolExecution` 的键 `count_chars` 对应服务声明的工具名，注册后使用 `plugin.text-metrics.count_chars`。完整字段见[插件清单参考](./plugin-manifest.md)。

### 实现 MCP 服务 {#实现-mcp-服务}

将以下内容保存到 `text-metrics/provider.py`。`tools/list` 返回工具契约，`tools/call` 执行工具。

```python
import json
import sys

COUNT_CHARS = {
    "name": "count_chars",
    "title": "统计字符",
    "description": "统计给定文本的 Unicode 码点数",
    "inputSchema": {
        "type": "object",
        "properties": {"text": {"type": "string"}},
        "required": ["text"],
        "additionalProperties": False,
    },
    "outputSchema": {
        "type": "object",
        "properties": {"characters": {"type": "integer"}},
        "required": ["characters"],
    },
}


def count_chars(arguments):
    text = arguments.get("text")
    if not isinstance(text, str) or set(arguments) != {"text"}:
        raise ValueError("请输入 text 字符串")
    return {"characters": len(text)}


def handle(method, params):
    if method == "initialize":
        version = params.get("protocolVersion")
        if version not in ("2025-03-26", "2025-06-18", "2025-11-25"):
            version = "2025-11-25"
        return {
            "protocolVersion": version,
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "text-metrics", "version": "1.0.0"},
        }
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": [COUNT_CHARS]}
    if method == "tools/call" and params.get("name") == "count_chars":
        arguments = params.get("arguments", {})
        if not isinstance(arguments, dict):
            raise ValueError("arguments 必须是对象")
        value = count_chars(arguments)
        return {
            "content": [{"type": "text", "text": json.dumps(value)}],
            "structuredContent": value,
        }
    raise LookupError("未知方法或工具")


for line in sys.stdin:
    request = json.loads(line)
    if "id" not in request:
        continue
    response = {"jsonrpc": "2.0", "id": request["id"]}
    try:
        response["result"] = handle(request["method"], request.get("params", {}))
    except ValueError as error:
        response["error"] = {"code": -32602, "message": str(error)}
    except LookupError as error:
        response["error"] = {"code": -32601, "message": str(error)}
    print(json.dumps(response), flush=True)
```

标准输出每行只写一条 MCP 消息，日志写入标准错误。生产服务可以用 [MCP SDK](https://modelcontextprotocol.io/docs/sdk) 处理协议与传输。

## 导入并验证 {#导入并验证}

1. 打开 **工具与扩展 → 插件 → 导入插件**，选择外层 `text-metrics` 目录。
2. 启用「文本统计」。在对话中输入「用文本统计插件统计 你好🙂 的字符数」。
3. 在调用记录中确认工具为 `plugin.text-metrics.count_chars`，输入为 `{"text":"你好🙂"}`，输出为 `{"characters":3}`。

启用失败时，先确认 Pudding 所在进程能从 PATH 找到 Python，再核对 `args` 中脚本的相对路径。修改插件后，先停用，重新导入同 `id` 的目录，再启用。

## 新增工具 {#新增工具}

1. 在服务端增加一个稳定的工具名、描述、输入 Schema 和调用处理程序。例如 `normalize_text` 接收 `text` 与 `form`，返回规范化后的文本。
2. 将新定义加入 `tools/list`，在 `tools/call` 中按原始名称分发。用 `required`、`enum`、长度范围等约束参数，并在服务端校验业务前置条件。
3. 在 `entry.toolExecution.normalize_text` 声明实际执行效果，更新插件版本并重新导入。用 `plugin.text-metrics.normalize_text` 验证调用。

写入能力可以拆成读取与应用两个工具。读取返回稳定的 `resourceId` 和当前版本，应用接收 `resourceId`、`expectedVersion` 和明确的修改参数。后台动作应区分提交回执、任务终态与业务核验。字段和回执格式见[工具契约](./plugin-tools.md)。

## 连接现有服务 {#连接现有服务}

已经运行的 MCP 服务使用 Streamable HTTP 地址。用以下对象替换清单中的整个 `entry`，并按该服务的原始工具名补齐执行策略。

```json
{
  "run": "http://127.0.0.1:9000/mcp",
  "timeoutMs": 30000
}
```

Pudding 启用时连接该地址。服务负责 MCP 握手、工具目录和工具调用。需要鉴权时可声明 `entry.headers`。打包好的本机程序使用 `./provider.exe`，实现 Pudding C ABI 的 Windows DLL 使用 `./provider.dll`。各入口支持的附加参数见[入口类型](./plugin-manifest.md#入口类型)。

## 绑定快捷任务与定时任务 {#绑定任务}

快捷任务绑定已注册的完整工具名和固定参数。用表单封装后点击运行即可验证。下面是本例的单动作绑定。

```json
{
  "applicationName": "文本统计",
  "targetName": "统计固定文本",
  "action": {
    "tool": "plugin.text-metrics.count_chars",
    "arguments": { "text": "你好🙂" }
  }
}
```

多动作使用 `steps`，每步可以带 `prepare` 只读检查，或使用独立的 `waitSeconds` 步骤。当前版本绑定时要求目标工具的 `deferred` 为 `false`。业务 ID 建议使用稳定的 `resourceId` 或 `itemId`。`jobId`、`requestId`、`contextId`、`objectId`、`attemptId` 会按临时标识拒绝。

定时任务引用已发布的快捷任务。工具须声明 `unattended: "allowed"`、`modelUsage: "none"` 和明确的执行效果，并使用固定参数。需要提供内置收尾动作时，配置 [`scheduleDefaults`](./plugin-manifest.md#定时收尾)。系统触发的设置步骤见[定时任务](./scheduled-tasks.md)。

插件附带操作说明时，通过 [`skills`](./plugin-manifest.md#清单字段) 指向技能目录，技能正文见[技能开发](./skill-development.md)。
