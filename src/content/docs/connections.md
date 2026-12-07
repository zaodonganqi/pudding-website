---
title: BetterGI 接入与软件适配
description: 查看布丁工坊（Pudding）对 BetterGI（更好的原神）、三月七小助手、绝区零一条龙与 MaaEnd 的适配状态、连接入口和源码。
---

# 连接工具与适配状态

布丁工坊（Pudding）通过适配插件连接已安装的工具。先在下表确认当前状态，再按相应的入口操作。

## 软件适配一览

| 软件 | 当前状态 | 查看详情 |
| --- | --- | --- |
| BetterGI（更好的原神） | Windows 安装包内置 | [连接 BetterGI](#连接-bettergi) |
| 三月七小助手（March7thAssistant） | 适配包暂停分发 | [三月七小助手适配](#三月七小助手) |
| 绝区零一条龙（ZZZ 一条龙） | 适配包暂停分发 | [绝区零一条龙适配](#绝区零一条龙) |
| MaaEnd（MAA 终末地小助手） | 适配包暂停分发 | [MaaEnd 适配](#maaend) |

## 连接 BetterGI

### 1. 启动软件

安装并打开 [BetterGI（更好的原神）官方版](https://github.com/babalae/better-genshin-impact)。等待 BetterGI 的主界面出现，再打开 Pudding。

### 2. 连接

在 Pudding 侧栏点击`BetterGI`，再点`连接`。如果页面提示软件未运行，确认 BetterGI 已启动，再连接一次。

### 3. 检查是否可用

连接成功后，同一页面会显示可用接口。此时可以打开对话，选中`只读`，发送「查看 BetterGI 的连接状态」。

看到已连接后，可以在对话中查询软件状态和已有配置组。需要重复运行的配置组，可以按[快捷任务](./quick-tasks.md)封装。 [BetterGI 适配源码](https://github.com/Pudding-Player/Pudding-BGI-Bridge)

## 其他工具

以下三个适配包暂停分发。各自的仓库保留源码和接口说明。

### 三月七小助手

三月七小助手（March7thAssistant）面向《崩坏：星穹铁道》。Pudding 的适配源码提供任务目录、状态查询和配置管理接口。 [三月七小助手项目](https://github.com/moesnow/March7thAssistant) · [Pudding 三月七小助手适配源码](https://github.com/Pudding-Player/Pudding-March7th-Bridge)

### 绝区零一条龙

绝区零一条龙又称 ZZZ 一条龙，项目仓库名为 ZenlessZoneZero-OneDragon。Pudding 的适配源码包含配置读取、任务状态与执行接口。 [绝区零一条龙项目](https://github.com/OneDragon-Anything/ZenlessZoneZero-OneDragon) · [Pudding 绝区零一条龙适配源码](https://github.com/Pudding-Player/Pudding-ZZZ-Bridge)

### MaaEnd

MaaEnd 是《明日方舟：终末地》的 MAA 小助手。Pudding 的适配源码经 MaaEnd 的本机服务读取实例、任务目录和选项。 [MaaEnd 项目](https://github.com/MaaEnd/MaaEnd) · [Pudding MaaEnd 适配源码](https://github.com/Pudding-Player/Pudding-MAAEnd-Bridge)

## 技能与插件

在侧栏打开「工具与扩展」。

- **技能**是在模型处理任务时使用的操作说明。在`技能`页点击`导入技能`，选择包含 `SKILL.md` 的目录。
- **插件**用于附带技能或接入工具。在`插件`页点击`导入插件`，选择包含清单的插件根目录，再打开列表里的开关。

插件附带的技能随插件一起启用或停用。想给 Pudding 接入自己的工具，可以从[插件开发](./plugin-development.md)里的最小示例开始。
