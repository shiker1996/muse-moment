# 图片上传到公开 CDN（又拍云）

把一张本地 PNG、JPEG、WebP 或 GIF 上传到**使用者自己的又拍云账号**，返回无需登录就能访问的 HTTPS 直链。只负责上传，不负责生成图片或发布动态。

## 使用前提

- 用户明确要把某张图片公开上传；不要把私人照片、聊天中收到的图或没有授权的图片自动上传。
- 技能目录里已有使用者自己的 `.env`，字段见 `README.md`。凭据只保存在该文件或使用者的凭据注入机制中。
- Node.js 18 或更高版本。脚本只使用 Node 内置模块，不用安装 npm 依赖。

## 用法

查询帮助：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs --help
```

只检查参数、路径和计划地址，不发起上传：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs --dry-run "<图片路径>" --prefix moments
```

真实上传一张：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs "<图片路径>" --prefix moments
```

`--prefix` 可选，默认取 `.env` 的 `UPYUN_PREFIX`，再默认 `moments`。对象键由时间戳和随机串组成，不覆盖已有文件。

成功时输出 JSON：

```json
{"success":true,"data":{"url":"https://images.example.com/moments/...","key":"moments/..."}}
```

## 结果确认

- 只有退出码为 0、`success: true`、`data.url` 是 HTTPS 且可匿名访问时，才能把 URL 用于下一步。
- 失败时如实报告，不要编造链接，不要把本地路径当成 HTTP URL。
- 上传是公开操作；确认图片本身适合公开，且路径、扩展名与实际内容相符。
- 脚本不移动、删除或修改原始图片；一次只上传一张。
- 不要读取或复述 `.env` 中的凭据。脚本的错误输出会对已知凭据做替换。

## 与发布流程衔接

拿到经过确认的 HTTPS 直链后，使用 `publish_moments` 技能发布动态。本技能不重复定义发布、Markdown 排版、系统头图验收或去重规则；这些规则只维护在 `publish_moments` 中。
