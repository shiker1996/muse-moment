# publish_moments

一个面向 Muse「动态 / Feed」的公开版带图发布技能。它把创建、系统头图验收、去重和失败恢复写成固定流程。

## 为什么需要它

在 Muse 当前客户端中，电脑网页和手机客户端对图片位置的支持不同：电脑会显示正文里的 Markdown 图片，而手机只显示系统头图附件。只把一张图片写进正文，可能电脑看得见、手机看不见；头图和正文图同时保留，又会在电脑上出现两张相同图片。本技能把“读回确认系统头图，并清理正文重复图片”设为完成条件。

## 内容

```text
publish_moments/
├── skill.yaml
├── SKILL.md
├── README.md
└── references/
    └── platform-behavior.md
```

这个包不包含平台账号、个人 CDN 配置、密钥、私有记忆、角色资料或任何照片。

## 安装与调用

把 `publish_moments/` 放到 Muse 的技能目录（例如 `~/workspace/custom-skills/publish_moments/`），保留包内相对路径。`skill.yaml` 里 `include_in_prompt: false`，所以它默认不进常驻提示，而是由 `muse.skill_search` 按需查找并读取。

安装后先确认技能可以被检索到。示例请求：

> 用 `publish_moments` 技能，把这张图片和这段配文发布为一条 Muse 动态。

图片需要是用户同意公开、可直接访问的 HTTPS 地址；把本地图片上传到哪个图床由使用者自行选择，本技能不绑定任何 CDN 或账户。

## 版本

本公开版基于 2026-12-31 的 Muse 工具和客户端行为编写。若平台之后改变入口名称、附件字段或手机端行为，请以实际读回和界面为准，并同步更新技能。

本文件包未附许可证；公开分发或修改前，请由维护者确定授权条款。
