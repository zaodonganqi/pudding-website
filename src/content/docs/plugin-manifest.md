---
title: 插件参数
description: 插件参数的类型、默认值、入口配置、连接控制和定时收尾。
referenceTables: true
---

# 插件参数

清单路径为 `.pudding-plugin/manifest.json`，编码为 UTF-8，`schemaVersion` 固定填写 `2`。入门项目见[插件开发](./plugin-development.md)。

## 基础参数 {#清单字段}

| 参数 | 类型 / 默认值 | 说明 |
| --- | --- | --- |
| `schemaVersion` | 整数，必填 | 填 `2`。 |
| `id` | 字符串，必填 | 安装标识与工具命名空间。导入允许 ASCII 字母、数字、连字符和下划线，最长 80 字符。接入软件连接页时使用小写字母或数字开头，最长 64 字符。 |
| `name` | 字符串，必填 | 插件列表显示名。 |
| `version` | 字符串，必填 | 插件 SemVer，例如 `1.0.0`。升级保留 `id`。 |
| `versionUrl` | URL，可选 | 插件维护的版本 JSON 地址。声明后可[检查更新](#版本检测)。 |
| `description` | 字符串，`""` | 插件列表中的用途说明。 |
| `entry` | 对象，可选 | 一个运行入口。只分发技能的插件可省略。 |
| `skills` | 字符串数组，`[]` | 从插件根目录出发的技能目录，例如 `["./skills"]`。 |
| `controls` | 对象，`{}` | 界面控制操作名到插件工具完整名的映射。见[软件连接](#软件连接)。 |
| `scheduleDefaults` | 对象，`{}` | 内置定时收尾动作到工具调用的映射。见[定时收尾](#定时收尾)。 |

图标可放在 `.pudding-plugin/icon.png`。导入选择插件外层目录。一个目录最多 1,000 个文件，合计最多 50 MB，符号链接会被拒绝，`node_modules` 和 `.git` 会跳过。进程所需依赖应随可执行文件分发，或安装到目标机器。

## 入口类型 {#入口类型}

`entry.run` 是必填字符串，单独决定入口类型。

- **包内 stdio MCP**。填写 `"./provider.exe"`，Pudding 启用时从插件目录启动程序。外部程序可填 `"inventory-mcp"` 等 PATH 命令或绝对路径。可用 `args`、`timeoutMs`、`toolExecution`、`toolAliases`。
- **Streamable HTTP MCP**。填写 `"https://example.com/mcp"` 等完整地址，Pudding 连接已运行的服务。可用 `headers`、`timeoutMs`、`toolExecution`、`toolAliases`。
- **原生 DLL**。填写 `"./provider.dll"`，DLL 架构须与 Pudding 一致。通过 `settings` 提供插件私有配置。

`builtin:<id>` 由 Pudding 自己提供，用户导入的插件使用上述入口。包内路径使用 `./` 或明确的目录前缀，并指向包内文件。命令和参数分别填写。

| 附加参数 | 类型 / 默认值 | 说明 |
| --- | --- | --- |
| `args` | 字符串数组，`[]` | 逐项传递给 stdio 子进程。子进程的工作目录为已安装的插件目录。 |
| `headers` | 字符串键值对象，`{}` | Streamable HTTP 请求头。整项值可以是环境变量占位符，如 `"Authorization": "${ENV:MY_AUTHORIZATION}"`。环境变量应包含完整的请求头值，例如 `Bearer <token>`。 |
| `timeoutMs` | 正整数，`30000` | MCP 握手与单次协议请求的时间限制，单位毫秒。每个工具还有独立的执行预算。 |
| `toolExecution` | 对象，`{}` | 以服务端原始工具名为键。字段见[执行策略](./plugin-tools.md#执行策略)。 |
| `toolAliases` | 字符串键值对象，`{}` | 原始工具名到 `<插件 ID>.<兼容名>` 的映射。例如 `{"find_item":"inventory.item.find"}`。两个名字调用同一个工具，兼容名按需发现。 |
| `settings` | JSON 值，`null` | DLL 的私有配置，随 `describe` 和 `invoke` 请求传给 DLL。 |

stdio 服务以标准输入输出交换 UTF-8 JSON-RPC。子进程继承 `PATH`、`SystemRoot`、`WINDIR`、`TEMP`、`TMP`，并收到指向独立数据目录的 `PUDDING_PLUGIN_DATA_DIR`。插件负责创建数据目录和解释其中的配置文件。

DLL 导出 `pudding_plugin_v1`。`describe` 返回工具定义数组，执行策略写在每个定义的 `execution`。`invoke` 接收 `tool`、`arguments` 和 `settings`，返回 UTF-8 JSON。宿主提供输出缓冲区，函数返回 `0` 表示成功。[C ABI 头文件](https://github.com/Pudding-Player/Pudding/blob/main/src/extension/native-plugin.h)

## 版本检测 {#版本检测}

在插件清单填写 `versionUrl`。Pudding 读取这个地址并比较已安装版本，插件维护者提供最新版号和发布页。

```json
{
  "id": "text-metrics",
  "version": "1.1.0",
  "releaseUrl": "https://example.com/text-metrics/releases/1.1.0"
}
```

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `id` | 字符串 | 与已安装插件 ID 一致。 |
| `version` | SemVer 字符串 | 插件维护者发布的可用版本。 |
| `releaseUrl` | HTTP 或 HTTPS URL | 插件维护的发布页及更新说明。 |

在「工具与扩展 → 插件」点「检查更新」。有较新版本时，从结果打开发布页，按插件提供的方式更新。停用的插件也可以检查版本。

执行 Pudding 安装包时，按插件清单的 `version` 比较同一 `id`。已装版本低于随包版本时自动升级，同版或更高版本保留。

## 软件连接 {#软件连接}

同时声明 `status` 与 `connect`，插件详情会显示为软件连接入口。控制工具按同样的工具契约由服务提供，Pudding 经界面调用。

```json
{
  "status": "plugin.inventory.connection_status",
  "connect": "plugin.inventory.connect",
  "disconnect": "plugin.inventory.disconnect"
}
```

| 操作 | 参数对象 | 返回约定 |
| --- | --- | --- |
| `status` | `{}` | `connected` 为布尔值。可附 `reason`、`endpoint`、`version`、`buildIdentity`。声明为只读。 |
| `connect` | `{}`，或含可选布尔值 `startIfNotRunning` | 返回实际连接状态。若本次确实启动了软件，返回 `launched: true`。 |
| `disconnect` | `{}` | 返回断开后的状态。该项可省略。 |

界面还识别成对的 `catalog`、`describe`，以及 `recoveryList`、`recoveryStatus`、`recoveryPreview`、`recoveryRestore`。这些入口接入已有面板，参数与返回结构以产品的 [IPC 类型](https://github.com/Pudding-Player/Pudding/blob/main/web/src/ipc/types.ts)和[调用定义](https://github.com/Pudding-Player/Pudding/blob/main/web/src/ipc/api.ts)为准。`controls` 中使用的工具移入界面控制表。供聊天或快捷任务调用的操作要保留一个普通工具入口。

## 定时收尾 {#定时收尾}

`scheduleDefaults` 支持 `closeGame` 和 `closeToolSoftware`。下面是该字段的值。

```json
{
  "closeGame": {
    "tool": "plugin.inventory.close_game",
    "arguments": {}
  },
  "closeToolSoftware": {
    "tool": "plugin.inventory.close_tool",
    "arguments": {}
  }
}
```

每项的 `tool` 是归属于本插件的普通工具完整名，`arguments` 是固定参数对象。定时任务会根据前一个快捷任务的写操作识别所属插件，并检查工具版本、输入契约和无人值守资格。当前版本中，包含固定等待步骤的快捷任务可以单独定时，追加内置收尾时会被拒绝。
