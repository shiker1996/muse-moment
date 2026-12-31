# muse-moment

用 Muse 生成的图片发一条带图动态。这个教程会带你完成：注册又拍云并领取试用额度 → 创建免费/低成本的公开图床 → 在 Muse 中安装技能 → 上传测试图片 → 发布动态并确认手机能看到。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> 新手建议先按本文手动发一条测试动态；跑通后，再考虑定时自动发布。

## 1. 准备清单

你只需要：

- 一个能使用自定义技能的 Muse 账号；
- 一个又拍云账号（用来取得图片的公开 HTTPS 链接）；
- ~~一个自己的域名，例如 `img.example.com`。正式使用需要域名已完成 ICP 备案并启用 HTTPS；~~
- Node.js 18 或更高版本（只在执行上传脚本时需要）。

仓库里的两个技能分别是：

- `publish_moments`：发布动态并验收系统头图；
- `image_cdn_upload`：把本地图片上传到你的又拍云。

## 2. 注册又拍云，领取免费试用额度

又拍云的云存储和 CDN 本身按量计费，**“免费”来自新人代金券或官网活动，不是永久免费套餐**。根据[又拍云账号与费用 FAQ](https://help.upyun.com/knowledge-base/%E8%B4%A6%E5%8F%B7%E5%8F%8A%E8%B4%B9%E7%94%A8%E7%B1%BB/)，新账号注册并提交实名认证会赠送 **61 元、有效期 1 个月**的代金券。其它活动、金额和有效期以官网/控制台为准。

1. 打开[又拍云官网](https://www.upyun.com/)，注册账号并完成实名认证。
2. 登录[又拍云控制台](https://console.upyun.com/)，查看费用中心里的代金券是否到账、有效期到什么时候。不要把它当成永久免费；到期后按实际用量扣费。
3. 如果页面提示实名资料审核或需要充值，请按控制台说明处理；优惠活动可向又拍云客服确认。

### 创建存储服务（bucket）

1. 在控制台进入「云产品 → 云存储」，点击「创建服务」。
2. 填写服务名称（就是 bucket 名称）、应用场景（图片可填「网页图片」）、存储类型（新手选「标准」）和加速区域。
3. 创建时或创建后，创建/授权一个**有该存储桶读写权限**的操作员。
4. 创建完成后，这个云存储服务就已经带 CDN 加速，不需要再单独购买一个 CDN。

官方步骤见[又拍云云存储快速入门](https://help.upyun.com/knowledge-base/quick_start/)。

### 获取 S3 访问凭证

`image_cdn_upload` 通过又拍云的 S3 兼容接口上传。请在控制台找到 S3 凭证：

- 「云存储 → 配置 → 存储管理 → 操作员授权 → S3 访问凭证」，或
- 「账号 / 操作员 → 编辑操作员」里的 AccessKey 信息。

需要的是 **AccessKey ID** 和 **SecretAccessKey**。**不是又拍云登录密码，也不是操作员登录密码。** 参考[又拍云 AWS S3 兼容文档](https://help.upyun.com/knowledge-base/aws-s3%E5%85%BC%E5%AE%B9/)。

### 绑定图片域名并打开 HTTPS

- 平台默认提供的加速域名只适合测试，正式使用请绑定自己的域名。
- 在「域名管理」添加域名并完成归属验证，然后到你的 DNS 服务商处添加一条 CNAME 记录，指向又拍云分配的 CNAME 地址（形如 `服务名.b0.aicdn.com`）。等待状态变为正常、CNAME 生效。
- 如果加速范围包含中国大陆，域名需要先完成 ICP 备案；新备案域名建议等待信息同步后再绑定。
- 在「HTTPS」配置中申请一张免费 DV 证书（如 Let's Encrypt）或上传自己的证书，并启用 HTTPS。脚本输出的地址是 `https://`；HTTPS 没配好时，上传成功也可能打不开图片。
- 如果开启了 Token 鉴权或 Referer 防盗链，先按平台文档确认公网能直接访问图片，否则手机上可能加载失败。

官方说明：[域名管理](https://help.upyun.com/knowledge-base/%E6%8E%A7%E5%88%B6%E5%8F%B0%E6%8C%87%E5%8D%97/#%E5%9F%9F%E5%90%8D%E7%AE%A1%E7%90%86)、[域名绑定与 CNAME](https://help.upyun.com/knowledge-base/cdn-quick-start/#CNAME-%E9%85%8D%E7%BD%AE)、[HTTPS 配置](https://help.upyun.com/knowledge-base/cdn-https/)。

## 3. 安装到 Muse

最简单的方式：把下面这句话原样发给你的 Muse，它会自己完成克隆、安装和验证：
```markdown
请克隆 https://github.com/shiker1996/muse-moment.git，把仓库 skills/ 下的
publish_moments 和 image_cdn_upload 两个技能安装到
~/workspace/custom-skills/（目录名保持不变），不要覆盖我已有的 .env 配置。
装完后用 muse.skill_search 分别查找 publish_moments 和 image_cdn_upload，
读回各自的 SKILL.md 标题，确认两个技能都能被检索到，再向我汇报。
看到 Muse 回报两个技能都检索到了，安装就完成了。克隆下来的仓库目录只是安装来源，装完可以删除，不需要保留。
两个技能都设置为 include_in_prompt: false：不会常驻加载，只有提到技能名或让 Muse 搜索时才会按需加载。因此以后发动态时，最好明确说「用 publish_moments」。
```
### 更新已安装的技能
以后仓库更新时，把上面那句话再发一次即可。重新复制会更新技能文件，你已经填好的 .env 不在仓库里，不会被覆盖。

### 手动安装（可选）
如果你能打开 Muse 的工作区终端，也可以手动执行：
```bash
git clone https://github.com/shiker1996/muse-moment.git /tmp/muse-moment
mkdir -p ~/workspace/custom-skills
cp -R /tmp/muse-moment/skills/publish_moments /tmp/muse-moment/skills/image_cdn_upload ~/workspace/custom-skills/
```
然后在 Muse 里确认能检索到它们：
```md
请使用 muse.skill_search 查找 publish_moments 和 image_cdn_upload，并读取对应的 SKILL.md。
```
## 4. 配置又拍云上传

配置写在上传技能目录的 `.env` 文件里：`~/workspace/custom-skills/image_cdn_upload/.env`。新手不用打开终端，按下面分两步走。

### 方式一：本地填好，上传给 Muse（推荐新手）

在自己电脑/手机上新建一个名为 `.env` 的文本文件，按下面「完整的 .env」格式填好六个字段，然后把文件上传到 Muse 对话里，并发送：

```text
这是我填好的 .env 文件。请把它放到
~/workspace/custom-skills/image_cdn_upload/.env，权限设为 600，
不要把文件内容发回聊天里。放好后跑一次 --dry-run 验证配置，
确认计划生成的图片地址正确，再向我汇报。
```

提醒：上传的文件会经过聊天附件留存。比把密钥贴在正文里好，但不如安全填写入口干净；介意的用户请用方式二。

### 方式二：对话代填 + 密钥安全填写

bucket 名、图片域名、prefix 这些不是秘密，直接在对话里说，让 Muse 建好文件：

```text
请帮我配置 image_cdn_upload 的 .env：bucket 是 xxx，图片域名是
img.example.com，prefix 用 moments，region 保持 auto。
密钥两行先留空，文件权限设为 600。建好后告诉我文件路径。
```

AccessKey ID 和 SecretAccessKey 是密钥，**不要贴在聊天正文里**：让 Muse 给你安全填写入口（密钥存进保险库，不进聊天记录），或者自己打开 `.env` 文件只补这两行后保存。

完整的 `.env` 长这样（六个字段）：

```bash
UPYUN_BUCKET=你的服务名
UPYUN_OPERATOR=你的S3_AccessKey_ID
UPYUN_PASSWORD=你的S3_SecretAccessKey
UPYUN_DOMAIN=img.example.com
UPYUN_S3_REGION=auto
UPYUN_PREFIX=moments
```

| 字段 | 填什么 |
| --- | --- |
| `UPYUN_BUCKET` | 又拍云云存储的服务名（bucket） |
| `UPYUN_OPERATOR` | S3 访问凭证的 **AccessKey ID**；沿用这个变量名只是为了兼容上传脚本 |
| `UPYUN_PASSWORD` | 对应的 **SecretAccessKey**，不是登录密码 |
| `UPYUN_DOMAIN` | 你已经绑定、开启 HTTPS 的图片域名，例如 `img.example.com`，不要写 `https://` 或末尾 `/` |
| `UPYUN_S3_REGION` | 新手保持 `auto` 即可 |
| `UPYUN_PREFIX` | 对象键前缀，例如 `moments`；只影响图片在存储桶里的路径 |

填完后让 Muse 验证一次（不联网、不上传）：

```text
请用 image_cdn_upload 的上传脚本对任意一张本地图片跑一次 --dry-run，
确认 .env 配置完整、计划生成的图片地址正确。不要把密钥内容发给我。
```

注意：

- **不要把 `.env` 发给别人、上传到 GitHub、写进公开动态或长期记忆。**
- `.env` 已写进 `.gitignore`；提交前检查 `git status`。
- 手动配置也可以：`cd ~/workspace/custom-skills/image_cdn_upload && cp .env.example .env && chmod 600 .env`，然后打开文件填六个字段。


## 5. 上传第一张测试图

在 Muse 里先让它生成一张用来测试的图片（例如一张简单的咖啡桌照片），确认图片已经保存在工作区。然后查出图片的本地路径，在终端验证上传脚本：

```bash
node --version
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs --help
```

`node --version` 必须是 18 或更高版本。

先做一次不联网的检查：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs \
  --dry-run "/工作区/测试图片.jpg" --prefix moments
```

`--dry-run` 只检查配置、文件扩展名和计划生成的地址，不会上传。确认无误后去掉 `--dry-run` 进行真实上传：

```bash
node ~/workspace/custom-skills/image_cdn_upload/bin/upload.mjs \
  "/工作区/测试图片.jpg" --prefix moments
```

成功时会看到类似结果：

```json
{
  "success": true,
  "data": {
    "url": "https://img.example.com/moments/....jpg",
    "key": "moments/....jpg"
  },
  "contentType": "image/jpeg",
  "bytes": 123456
}
```

把 `data.url` 复制到手机浏览器的无痕/未登录窗口打开。能看到图片，说明 CDN 域名和 HTTPS 配置正常。**图片上传后就是公开可访问的。**

## 6. 用 Muse 生成的图片发第一条动态

在 Muse 聊天里发送类似下面的请求（替换图片路径和文案）：

```text
请用你刚才生成的图片 `/工作区/测试图片.jpg`，按下面流程发一条 Muse 动态：

1. 先用 muse.skill_search 找到并阅读 image_cdn_upload 和 publish_moments 两个技能。
2. 用 image_cdn_upload 上传这张图片，确认返回的 HTTPS 直链可公开访问。
3. 用 publish_moments 发布一条带图动态，标题和配文如下：
   标题：周末的一杯咖啡
   配文：今天的阳光很好，给自己留十分钟，慢慢喝一杯。
4. 等后台生成后读回动态记录：必须确认系统头图附件已保存；如果正文仍有 Markdown 图片，只删除正文图片那一行并再次读回。最终只保留一张系统头图，不能只有正文图，也不能同时显示两张图。
5. 确认成功后告诉我动态标题和读取结果；如果系统头图没有生成，按技能规则报告，不要谎称已经发布成功。
```

为什么要这样确认：Muse 手机端显示的是**系统头图附件**；正文里的 Markdown 图在电脑端会显示，在手机端却不能当作图片显示。因此验收必须读回记录，不能只看电脑截图。

## 7. 常见问题

**上传脚本提示找不到 `.env` 或配置不完整**

确认 `.env` 放在 `~/workspace/custom-skills/image_cdn_upload/.env`，不是仓库根目录；六个字段都已填写。

**上传返回 401 / 403**

确认填的是 S3 的 AccessKey ID 和 SecretAccessKey、操作员已关联该存储桶且有读写权限；不要使用登录密码。检查完可以重新保存 `.env` 再试。

**上传成功但图片地址打不开**

检查 `UPYUN_DOMAIN` 是否就是已绑定的加速域名、CNAME 是否生效、HTTPS 证书是否已启用。平台默认测试域名不适合作为正式发布地址。

**手机看不到动态里的图**

让 Muse 使用 `publish_moments` 读回这条动态，确认是否有系统头图附件。只有正文 Markdown 图、没有头图时不满足移动端显示要求，不能靠反复改文字解决。

**电脑上出现两张相同图片**

系统头图和正文 Markdown 图同时存在。先确认系统头图已经保存，再只删除正文里的 Markdown 图片那一行，并再次读回确认只剩系统头图。

**`muse.skill_search` 找不到技能**

确认两个技能目录都在 `~/workspace/custom-skills/` 下，并且目录名分别为 `publish_moments`、`image_cdn_upload`；再让 Muse 重新搜索一次。

## 可选：让它自动生成并发布

手动流程跑通后，可以把 `templates/daily-moments.md` 复制为自己的定时任务，替换其中的 `{{...}}` 占位符。若后台发布环境只有创建工具、不能读回动态记录，请同时使用 `templates/verify-publish.md` 让有完整工具的会话完成验收。没有可靠验收路径时，不要创建动态。

## 许可证

本项目采用 [MIT License](LICENSE)。
