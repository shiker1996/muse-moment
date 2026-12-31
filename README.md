# muse-moments-pipeline

用 Muse 生成的图片发布一条在桌面和手机都显示正确的 Muse 动态：**生成 → 质量检查 → 上传 → 发布 → 读回验收 → 去重**。

![License pending](https://img.shields.io/badge/license-not%20selected-lightgrey)

## 仓库内容

```text
muse-moments-pipeline/
├── README.md
├── .gitignore
├── skills/
│   ├── publish_moments/            # 动态创建规则、头图验收、去重与恢复
│   └── image_cdn_upload/           # 可选的通用又拍云上传技能和脚本
├── templates/
│   ├── daily-moments.md            # 定时生成与发布的任务模板
│   └── verify-publish.md           # 无读回工具时的主聊天一次性验收模板
└── docs/
    └── architecture.md             # 组件边界与平台限制
```

本仓库包含 **2 个可安装 Skill、1 个可选上传脚本、2 个任务模板**。图片由使用者的 Muse 内置生成工具产出；定时调度由使用者自己的 Muse 提供，因此它们不算 Skill，也不由本仓库托管。

## 为什么不是只发一个技能

Muse 手机端显示的是动态的**系统头图附件**，不渲染正文里的 Markdown 图；电脑端则会显示正文图和头图。很多“电脑看得见、手机看不见”或“一张图变成两张”的问题，来自创建环境无法在发布当轮读回记录和清理重复的正文图。

因此本仓库把职责拆成两件独立的事：

- **上传由可替换的 `image_cdn_upload` 负责**，使用者用自己的 CDN 账号；如果已有图床，可只用 `publish_moments`。
- **发布由唯一的 `publish_moments` 规则负责**：只有读回确认系统头图已保存后才算完成，并且必须清理正文重复图后再次读回。

角色设定、参照照片、私有记忆和账号配置不属于这个仓库。生成时请使用你拥有授权的角色和图片。

## 安装

环境要求：

- 一个允许安装自定义技能的 Muse 环境，具备动态创建、读回、更新工具；如使用定时模板，还需要可用的定时任务机制。
- 可选：自己的又拍云账号和公开域名，用于 `image_cdn_upload`。
- 使用上传脚本需要 Node.js 18+（仅内置模块，无 npm 依赖）。

把两个技能目录复制到 Muse 的自定义技能目录，例如：

```bash
mkdir -p ~/workspace/custom-skills
cp -R skills/publish_moments skills/image_cdn_upload ~/workspace/custom-skills/
```

如果已经有其他图片上传方式，可以只安装 `publish_moments`。

在 `~/workspace/custom-skills/image_cdn_upload/` 中：

```bash
cp .env.example .env
# 填入自己的又拍云配置
chmod 600 .env
```

不要把真实 `.env` 提交到 Git。仓库根目录的 `.gitignore` 已排除 `.env`/`*.env`。

安装后可让 Muse 用 `muse.skill_search` 查找 `publish_moments` 和 `image_cdn_upload`。`publish_moments` 的 `include_in_prompt` 为 `false`，按需使用。

## 手动使用

1. 用自己的 Muse 图像生成能力生成一张经确认的图片（例如平台内置的 `media.image_gen`）。参考照片和角色卡由你自行提供。
2. 检查图片质量、授权与隐私。不要公开未经本人同意的他人肖像或私密内容。
3. 用 `image_cdn_upload` 上传这张图，取得公开 HTTPS 直链；或者使用你自己已有的公开图床。
4. 请求 Muse 使用 `publish_moments` 发布动态，提交标题/配文和图片直链。
5. 等后台生成后读回验收：系统头图存在、正文没有 Markdown 图片语法、最终只有一张系统头图。

或者直接对 Muse 说：

> 用 `publish_moments` 发布这张图片和这段配文。

上传单张图片：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs \
  "/path/to/photo.webp" --prefix moments
```

只验证配置和地址、不联网：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs \
  --dry-run "/path/to/photo.webp" --prefix moments
```

## 定时发布

把 `templates/daily-moments.md` 复制到自己的定时任务，替换全部 `{{...}}` 私有占位符，并在其中指向自己的角色资料和参考图。这个模板只编排流程，发布/去重规则以 `publish_moments` 为准。

如果后台发布环境只有创建工具、没有读回/更新工具，不要在该轮直接把任务标记为完成：使用 `templates/verify-publish.md` 交给具备完整动态工具的会话做一次性验收。没有可靠验收路径时不要创建动态。

## 隐私与安全

- 仓库不包含 API Key、CDN 密码、Cookie、私人 CDN 域名、真实账号、角色卡、记忆或参考照片。
- 上传会让图片公开可访问；发布动态也是公开动作，只在内容、署名、肖像和平台规则均获授权时执行。
- 不要将 `.env` 或日志中的签名 URL、凭据写入技能、记忆或公开动态。
- 不要把别人的私有照片当作自己的虚拟角色参考。

## 测试与限制

开发时可在本地运行：

```bash
node --check skills/image_cdn_upload/bin/upload.mjs
node skills/image_cdn_upload/bin/upload.mjs --help
```

上传脚本的真实上传需要你自己的配置。公开仓库本身没有绑定真实账号，也不包含真实动态测试。Muse 的客户端和工具行为可能更新，平台经验的核验日期见 `skills/publish_moments/references/platform-behavior.md`。

## 许可证

尚未选择许可证。公开分发前由仓库维护者确定授权条款。
