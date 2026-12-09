---
title: BetterGI 接入与软件适配
description: 查看布丁工坊（Pudding）对 BetterGI（更好的原神）、三月七小助手、绝区零一条龙与 MaaEnd 的适配状态、连接方式和技能插件入口。
---

# 连接工具与适配状态

Pudding 通过适配插件连接本机已安装的工具软件。连接前先确认下方适配状态，**当前只有 BetterGI 随安装包内置提供**。

## 软件适配一览

| 软件 | 当前状态 | 说明 |
| --- | --- | --- |
| BetterGI（更好的原神） | Windows 安装包内置 | [连接 BetterGI](#连接-bettergi) |
| 三月七小助手（March7thAssistant） | 适配包暂停分发 | [查看适配源码](#三月七小助手) |
| 绝区零一条龙（ZZZ 一条龙） | 适配包暂停分发 | [查看适配源码](#绝区零一条龙) |
| MaaEnd（MAA 终末地小助手） | 适配包暂停分发 | [查看适配源码](#maaend) |

## 连接 BetterGI

先打开 [BetterGI 官方版](https://github.com/babalae/better-genshin-impact)，等 BetterGI 主界面出来后再打开 Pudding；然后在侧栏点击 `BetterGI → 连接`。如果提示软件未运行，确认 BetterGI 已经启动后再点一次。

连上后同一页面会显示当前可用的接口，之后就能在对话里查状态、读配置组，或把常用配置组存成[快捷任务](./quick-tasks.md)。[BetterGI 适配源码](https://github.com/Pudding-Player/Pudding-BGI-Bridge)

## 其他工具

以下三个适配包目前已暂停分发，对应仓库仍保留源码和接口说明：

### 三月七小助手

面向《崩坏：星穹铁道》，适配源码提供任务目录、状态查询和配置管理接口。[三月七小助手项目](https://github.com/moesnow/March7thAssistant) · [Pudding 适配源码](https://github.com/Pudding-Player/Pudding-March7th-Bridge)

### 绝区零一条龙

项目仓库名为 `ZenlessZoneZero-OneDragon`，适配源码包含配置读取、任务状态与执行接口。[绝区零一条龙项目](https://github.com/OneDragon-Anything/ZenlessZoneZero-OneDragon) · [Pudding 适配源码](https://github.com/Pudding-Player/Pudding-ZZZ-Bridge)

### MaaEnd

面向《明日方舟：终末地》的 MAA 小助手，适配源码经 MaaEnd 的本机服务读取实例、任务目录和选项。[MaaEnd 项目](https://github.com/MaaEnd/MaaEnd) · [Pudding 适配源码](https://github.com/Pudding-Player/Pudding-MAAEnd-Bridge)

## 技能与插件

在侧栏打开`工具与扩展`：

- **技能**：给模型补充特定任务的操作说明。在`技能`页点击`导入技能`，选中包含 `SKILL.md` 的目录即可。
- **插件**：用于附带技能或接入本地工具。在`插件`页点击`导入插件`，选中插件根目录并打开列表开关。

插件自带的技能随插件启停。编写操作说明见[技能开发](./skill-development.md)，接入工具见[插件开发](./plugin-development.md)。
