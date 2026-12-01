# 研途助手

面向研究生的个人工作台。网页使用原生 HTML、CSS 和 JavaScript，无需安装前端依赖，也无需运行服务器程序来处理数据。

## 本地运行

在项目目录运行以下命令，然后访问 [本地预览](http://localhost:8000/)。PDF 阅读器通过网页地址加载本地渲染组件，请使用这个地址或 GitHub Pages。

```sh
python -m http.server 8000
```

首次打开时工作台为空。可以在「数据与设置 → 样例数据」手动加载示例，也可随后只清除样例，保留自己新建的条目。同一浏览器中，站点地址和端口不变时，刷新或重新打开页面会读回历史记录。

## 功能

- **今日概览与日常规划**查看近七天的习惯打卡、任务完成和专注趋势，并用习惯日历查看逐日记录。任务设有日期和时间且页面打开时，会收到站内到期提醒。导出 `.ics` 后可用系统日历继续管理。
- **心情日记**记录日期、正文和自评心情，按篇导出纯文本或 Word 文档。情绪分析支持本地规则和可选的云端模型。
- **科研工作台**记录论文阅读、实验进展和组会的当前进度、卡点与下一步。组会速记可以提取行动项，勾选后加入日常规划。
- **论文阅读**导入并在网页中阅读 PDF，记录论文信息、结论、证据和疑问，为原文选段添加批注，或把感悟和总结连成图谱。
- **每周复盘**按周汇总任务、打卡、科研和专注时长。可以选择日记作为素材、生成可编辑的周报，或把行动建议加入规划。
- **数据与设置**将工作台记录、论文 PDF、阅读卡、批注及图谱导出为 JSON。导入支持合并或替换。选择合并时，同编号记录以此浏览器版本为准。未包含论文的旧版备份会保留当前论文库。
- **清除本地数据**在「数据与设置 → 重置工作台」确认后，删除此浏览器里的工作台记录、样例、论文库和已保存的模型配置与 API Key，工作台恢复为空。

## 论文阅读

1. 打开「论文阅读」，选择一个 PDF。文档原件及笔记保存在当前网站的浏览器 IndexedDB 中。
2. 在「阅读批注」翻页、缩放或跳页。拖选 PDF 里的一段文字，点「批注所选文字」，写下你自己的批注、感悟或总结。笔记记录原文、页码和高亮位置，点击「定位原文」可以返回该段。纯图片扫描件可以阅读及添加按页笔记，选段批注需要 PDF 自带文字层。
3. 在「阅读卡」补充作者、年份、论文链接、核心结论、证据位置及读后疑问。
4. 打开「笔记图谱」，选中任意方块后点「新建连接方块」，就能产生一个指向新方块的连接。也可以连接已有方块、移除连线或拖动把手调整布局。

每篇论文可以单独导出 Markdown 笔记和下载原始 PDF。完整 JSON 备份包括 PDF 原件及笔记图谱，文件大小会随论文数量及体积增加。论文阅读和批注在本机完成，无需配置模型。渲染组件为随网站分发的 [Mozilla PDF.js](https://github.com/mozilla/pdf.js)，附带 [Apache 2.0 许可证](assets/vendor/pdfjs/LICENSE)。

## 大模型连接

在「数据与设置 → 大模型连接」选择 GPT、DeepSeek、豆包或千问，输入对应平台的 API Key，再点「保存配置」。应用会自动使用预设的模型和官方接口。

| 选项 | 默认模型 | API Key 来源 |
| --- | --- | --- |
| GPT | `gpt-6.1-terra` | [OpenAI API 平台](https://developers.openai.com/api/reference/overview/) |
| DeepSeek | `deepseek-flash` | [DeepSeek 开放平台](https://api-docs.deepseek.com/) |
| 豆包 | `doubao-seed-2-0-lite-260428` | [火山方舟](https://docs.volcengine.com/docs/ark/model-list?lang=en)，需为账号开通对应模型 |
| 千问 | `qwen-flash` | [阿里云百炼](https://www.alibabacloud.com/help/zh/model-studio/model-calling-in-sub-workspace)，预设使用北京地域，其他地域可在高级设置填写对应接口 |

「测试连接」使用表单中的配置，只发送固定测试文本。若账号需要特定模型 ID、豆包推理接入点 ID，或者你已有兼容 Chat Completions 的接口，可打开「高级设置」填入覆盖项。自定义 API 地址可以是基础地址或完整的调用地址，需要允许浏览器跨域请求。

勾选「在此浏览器记住 API Key」并保存配置后，刷新或重新打开网页仍可使用密钥。每个模型选项可以保存一把密钥，并绑定当时使用的 API 地址。取消勾选后保存，当前地址的密钥只在当前页面有效。点击「清除密钥」可删除当前模型的密钥。JSON 备份不包含密钥。点击「确认发送并分析」后，预览中的本次素材才会发给选中的服务。

本地情绪分析使用情绪关键词，本地周报使用统计与内容模板，本地组会速记依据行动关键词提取候选事项。页面标注结果来源。云端模式可以结合上下文生成分析和行动建议，生成结果在用户确认前不会自动添加到规划。

## 部署到 GitHub Pages

1. 将目录内容推送到你的 GitHub 仓库，确保 `index.html`、`.nojekyll` 和 `assets/` 位于仓库根目录。
2. 在仓库的 **Settings → Pages → Build and deployment** 选择 **Deploy from a branch**。
3. 选择代码所在分支（例如 `main`）和 **/(root)**，再保存。发布后的网址会出现在 Pages 设置页。

资源使用相对路径，页面使用哈希路由，可以直接运行在 `https://<用户>.github.io/<仓库>/`。本地预览和 GitHub Pages 各自拥有浏览器存储，需要跨地址迁移时，先导出 JSON，再在新地址导入。

[GitHub Pages 官方配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 答辩演示

添加「组会前对比两篇论文的指标」任务，完成后记录实验卡点。在日记里记录当时的感受并运行一次情绪分析。进入「每周复盘」选中用于演示的日记并生成周报，把其中一个建议加入下周规划，最后导出 JSON。需要展示实际大模型调用时，预先在当前页面配置可用的模型接口。

## 首页插画

使用内置图像生成工具制作 `assets/campus.webp`。生成提示词如下。

> Use case illustration-story. Asset type background of a postgraduate planner dashboard hero. Very wide crop 3:1, a contemporary Asian university library pavilion with a flat overhanging roof and warm softly glowing windows on the RIGHT THIRD, nestled amongst layered woodland hills and dark pine silhouettes. A winding pale stone path in the lower right leading to the library, soft morning mist, a muted pale chartreuse sun in the upper right. Quiet, refined editorial illustration in textured gouache and risograph print, small subtle paper grain, strongly cohesive muted olive-green, deep almost-black forest green, sage and soft lime palette. Sophisticated architectural illustration, not cartoon. The LEFT HALF is dark forest green, subdued, sparse and low contrast across its full height, deliberately reserved for white UI text overlay. Main interest center-right, no lettering or typography, no symbols, no logos, no borders, no layout mockup, full-bleed artwork.
