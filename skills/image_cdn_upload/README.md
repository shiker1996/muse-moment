# image_cdn_upload

通用图片上传技能（又拍云）。脚本只使用 Node 18+ 内置模块，真实上传前读取技能目录内的 `.env`。

## 配置

复制 `.env.example` 为 `.env`，填入自己的又拍云信息：

| 变量 | 含义 |
| --- | --- |
| `UPYUN_BUCKET` | 又拍云存储桶名 |
| `UPYUN_OPERATOR` | S3 访问凭证的 AccessKey ID（变量名沿用旧接口，不是操作员登录名） |
| `UPYUN_PASSWORD` | 对应的 SecretAccessKey（不是登录密码） |
| `UPYUN_DOMAIN` | 已绑定并公开可访问的图片域名，例如 `images.example.com`，不带路径 |
| `UPYUN_S3_REGION` | 又拍云 S3 接口使用的区域，通常为 `auto` |
| `UPYUN_PREFIX` | 对象键前缀，默认 `moments` |

`.env` 已被仓库根目录的 `.gitignore` 排除。POSIX 环境建议把权限设为 `600`。仓库、README 和日志中永远不要写入真实值。

## 本地检查

```bash
node bin/upload.mjs --help
node bin/upload.mjs --dry-run "<本地图片路径>" --prefix moments
node bin/upload.mjs "<本地图片路径>" --prefix moments
```

输出 JSON 到标准输出：成功时包含 `data.url`、`data.key`、`contentType`、`bytes`；`--dry-run` 只检查本地配置与文件，不联网。失败时退出码非 0。

## 边界

- 只支持单张 PNG/JPEG/WebP/GIF；`jpeg` 扩展名在对象键中规范为 `.jpg`。
- 使用 `public-read` 语义上传，图片会被公开访问。只上传用户明确同意公开的图片。
- 上传的 CDN 域名来自使用者配置；本仓库不提供托管、账号或密钥。
- 发布动态时改用同仓库的 `publish_moments` 技能。不要在本技能里复制发布规则。
