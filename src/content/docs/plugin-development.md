---
title: 插件开发
description: 声明插件入口，导入插件，并验证工具的请求与响应。
---

# 插件开发

## 插件包 {#创建插件目录}

```text
text-metrics/
├── .pudding-plugin/
│   └── manifest.json
└── text-metrics.exe
```

### 声明入口 {#填写清单}

将清单保存为 `.pudding-plugin/manifest.json`。`./text-metrics.exe` 相对于插件根目录。

```json
{
  "schemaVersion": 2,
  "id": "text-metrics",
  "name": "文本统计",
  "version": "1.0.0",
  "entry": {
    "run": "./text-metrics.exe",
    "toolExecution": {
      "count_chars": {
        "effect": "readOnly",
        "verification": "none",
        "deferred": false,
        "unattended": "allowed",
        "modelUsage": "none"
      }
    }
  }
}
```

`toolExecution` 按服务端原名配置。本例的完整工具名为 `plugin.text-metrics.count_chars`。字段和默认值见[插件参数](./plugin-manifest.md)。

## 导入并验证 {#导入并验证}

1. [编译示例程序](./plugin-example.md)，将 EXE 放到清单声明的位置。
2. 在 **工具与扩展 → 插件 → 导入插件** 中选择 `text-metrics`，启用「文本统计」。
3. 在对话中输入「用文本统计查询 你好🙂 的字符数」，在调用记录中核对请求与响应。

### 请求

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `text` | 字符串 | 是 | 要统计的原文 |

```json
{"text":"你好🙂"}
```

### 响应

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `characters` | 整数 | Unicode 码点数 |

```json
{"characters":3}
```

启用失败时，检查 `entry.run` 指向的文件和 MCP 握手。更新时先停用，再导入同 `id` 的插件。 要提供[版本检测](./plugin-manifest.md#版本检测)，在清单声明 `versionUrl`。

## 新增工具 {#新增工具}

在示例的 `impl TextMetrics` 内添加 `#[tool]` 方法，定义输入和返回类型，再以原始工具名写入 `entry.toolExecution`。其他 MCP SDK 使用同样的[工具契约](./plugin-tools.md)。

## 连接现有服务 {#连接现有服务}

将 `entry.run` 改为 Streamable HTTP 地址，例如 `http://127.0.0.1:9000/mcp`。按服务端原名配置 `toolExecution`。鉴权填 `entry.headers`，其他入口见[入口类型](./plugin-manifest.md#入口类型)。

## 任务绑定 {#绑定任务}

下面是快捷任务的 `binding` 值。绑定使用完整工具名与固定参数。

```json
{
  "applicationName": "文本统计",
  "targetName": "统计固定文本",
  "action": {
    "tool": "plugin.text-metrics.count_chars",
    "arguments": {"text":"你好🙂"}
  }
}
```

| 用途 | 工具要求 |
| --- | --- |
| 快捷任务 | `deferred: false`。多个动作按顺序填入 `steps`。 |
| 定时任务 | 绑定已发布的快捷任务，工具声明明确效果、`unattended: "allowed"` 和 `modelUsage: "none"`。 |

- [快捷任务操作](./quick-tasks.md)
- [定时收尾字段](./plugin-manifest.md#定时收尾)
- [随包分发技能](./skill-development.md)
