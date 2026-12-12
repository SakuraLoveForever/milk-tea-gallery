# 一口好心情 · 奶茶品鉴馆

**在线访问：[打开奶茶品鉴馆](https://sakuraloveforever.github.io/milk-tea-gallery/)**

公开仓库：[SakuraLoveForever/milk-tea-gallery](https://github.com/SakuraLoveForever/milk-tea-gallery)

静态、可直接部署的个人茶饮评分网页。原始数据来自 [腾讯文档](https://docs.qq.com/sheet/DQVVTeVF6UEdPeU5T)，抓取快照为 **2026-12-03**。50 条评分、14 个品牌、5 杯满分，平均分 3.788（页面展示 3.79）。古茗保留品牌入口，但原表没有评分记录。

## 图片补全进度

当前 50 杯饮品收录 136 张图片记录：44 杯有 3 张、1 杯有 2 张、2 杯有 1 张、3 杯暂无图片。距离每杯至少 3 张还缺 14 张。2026-12-12 第四轮新增 19 张来自公开门店菜单、商品报道、团购图文、用户实拍与推广视频的图片。未用重复、换尺寸或裁切副本凑数，组合图完整保留、各计一张；目标仍未全部达成。

优先检索官方小程序资料，但没有直接取得官方小程序截图，不把媒体收录图或推广视频称作官方截图。贡茶加拿大卡尔加里、温尼伯门店的同名椰果奶茶、抹茶奶茶明确标为加拿大地区版本，未确认与国内配方完全一致；贡茶芝士多肉葡萄采用印有品名的团购主图，沪上阿姨椰果奶茶含双杯同框推广图。萃春疯西瓜脆啵啵含迷你杯及公开视频画面；洛神红山楂有椰果加料实拍。图片的品名、地区、版本与核查依据见 `sources/images-online-round4.json`。

第三轮桃葡新甜蜜为媒体收录的双杯套餐商品页截图，整图只计 1 张；CoCo 两张实拍来自菲律宾 BGC 门店，未验证其配方与国内一致；沪上阿姨椰果奶茶保留旧版报道名称「椰果经典奶茶」，另有新包装促销图及双杯推广画面。

图片版权属于各自权利人；来源及归属见页面图片来源链接和 `dist/images.json`，不包含在 Motion 的 MIT 许可中。除明确标注的 CC BY-SA 图片外，其余图片尚未核实再分发许可，公开展示不代表已获商业使用授权。

## 运行

无需安装项目依赖或构建。使用 HTTP 服务，避免浏览器对 `file://` 模块与 fetch 的限制：

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

打开 <http://127.0.0.1:4173>。发布时只需托管 `dist/` 的内容。

## 架构与改动入口

`dist/` 是手写静态站点，也是唯一发布目录，不是可删除重建的缓存。使用[原生 ES 模块](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)和相对路径，根路径和 GitHub Pages 项目子路径共用一份代码。离线脚本、原始证据和测试不参与页面运行。

| 要改什么 | 文件 | 职责 |
| --- | --- | --- |
| 启动与重试 | `dist/app.js`、`dist/js/resources.mjs` | 入口连接各视图；资源模块读取、校验两个 JSON。 |
| 查询规则 | `dist/data.mjs` | 筛选、排序、随机、已核实图片索引和状态选择，不访问 DOM 或网络。 |
| 收藏列表 | `dist/js/catalog.mjs` | 管理筛选条件、统计、卡片和列表过渡；用评分 ID 复用卡片。 |
| 详情与画廊 | `dist/js/detail.mjs` | 管理弹窗焦点、切图、图片重试和来源。 |
| 公共能力 | `dist/js/dom.mjs`、`dist/js/motion.mjs` | 创建节点、管理动效及减少动态效果偏好。 |
| 页面与样式 | `dist/index.html`、`dist/styles.css`、`dist/styles/` | 基础样式之后依次加载首屏与页脚、收藏、详情样式。各模块就近维护响应式规则。 |

评分和图片清单分别加载。评分就绪即可搜索、筛选、随机和打开详情；图片清单稍后到达时，只更新卡面和当前详情的图片区域。清单加载中、加载失败、已确认缺图是三种不同状态。图片重试不重新请求评分，也不重置筛选或重新打开弹窗。

## 功能与实现

- 饮品名／品牌搜索、14 品牌筛选、仅满分、评分升降序和原表顺序；同分保持原表顺序。
- “今天喝什么”均匀随机抽取当前结果中的一条真实记录；空结果时禁用。
- 原生 `<dialog>` 详情、Escape／关闭按钮／遮罩关闭、焦点恢复、键盘焦点圈和跳过导航。
- 本地 Motion 14.14.0：首屏展开、有限杯体漂浮、卡片进入／退出／FLIP 排序、详情动效。运行时跟随减少动态效果偏好。
- 首屏保留原创 SVG／CSS 装饰静物。卡片和详情只展示 `images.json` 中 `verified: true` 的对应商品真实图片，并标注每张来源类型和来源链接。缺图显示文字状态，不用插画代替。没有价格、评价文案、账号、埋点或实时同步。
- 原生图片画廊支持一张／多张缩略图、序号、前后切换、方向键和触摸滑动，固定图框及 `object-fit: contain` 保留海报完整；卡片懒加载，详情在打开后加载。网络失败显示文字和重试入口。
- `dist/data.json` 是页面数据；`sources/` 是不可改写的原始证据。使用工作表名作为品牌，柚小宁、萃春疯、喜茶的 A1 复制标题与表名不符，不采用错误标题。

## 测试

本机验证环境：Node 24、Python 3.14、Python Playwright 和 Chrome。完整检查只需一条命令，不用先启动预览服务：

```powershell
python -X utf8 tests/run.py
```

运行器先检查脚本和数据，再从本机空闲端口仅提供 `dist/`，默认模拟 `/milk-tea-gallery/` 部署路径，退出时关闭服务。可用 `--base-path /` 检查根路径，`--browser` 指定已有 Chromium 可执行文件，`--evidence` 指定输出目录。只检查离线逻辑和数据可运行 `node --test`。

- **真实数据**：逐条核对工作表 ID、行号、名字和小数评分。图片测试按饮品 ID、文件路径和来源对账，检查本地文件及同款重复内容，不访问外部网页，不能替代人工核实商品和版权。
- **交互**：覆盖各品牌、搜索、重置、稳定排序、随机当前结果、弹窗焦点环与恢复、键盘／触摸切图、快速连续操作、减少动态效果、加载延迟与失败重试、对比度及 1440／1024／390／320px 页面溢出。
- **测试图片**：`tests/image_gallery_test.py` 通过临时网络路由模拟 0／1／3／4 张图和异常情况。标为 `fixture` 的截图不代表真实图片覆盖率，测试资源不会进入发布目录。

默认截图和性能样本保存在 `evidence/architecture/latest/`。性能采样在热加载后执行 30 次过滤／排序和 12 次详情开关，记录 rAF 帧间隔、更新延迟、Long Tasks 和资源传输字节；结果只代表该次自动化负载。

## 更新评分与图片

1. 将新快照作为独立文件保存到 `sources/`，不要覆盖历史证据。`scripts/normalize.mjs` 从 `retrievedAt` 取快照日期，以工作表 ID 和原始行号生成饮品 ID。
2. 用离线工具预览数据，或指定一个**不存在**的输出文件。以下示例使用当前快照；省略输出路径时只打印 JSON。

   ```powershell
   node scripts/export-ratings.mjs sources/tencent-ratings-2026-12-03.json
   ```

3. 对比新旧记录。插行或重排行号可能让同一个 ID 对应不同饮品，须按品牌与品名复核图片归属，再更新 `dist/data.json`、`dist/images.json`、页面静态说明和测试中的快照预期。
4. 图片原件放在 `dist/assets/drinks/`。保留对应来源证据，只收录人工确认匹配的图片，排除的候选不进入发布清单。同步 README 统计并运行完整检查。

整个流程**不会向腾讯文档写入，也不会自动同步**。

## 第三方许可

仅复用 Motion 14.14.0 UMD，MIT，完整许可在 `dist/vendor/LICENSE-motion.md`。

- 上游：https://github.com/motiondivision/motion
- 固定资源：https://cdn.jsdelivr.net/npm/motion@14.14.0/dist/motion.js
- 用法：https://motion.dev/docs/quick-start

所有应用脚本、样式、装饰插画和已收录商品图片保留在本地。无运行时 CDN、远程字体和远程商品图片请求。图片保留原始来源与归属，不把媒体收录图称为官方小程序截图。

## GitHub Pages 发布

使用 GitHub 官方分支发布，无需构建依赖。Pages 来源为 `gh-pages` 分支根目录；该分支仅包含 `dist/` 的内容。更新网页后执行：

```sh
git add dist scripts tests README.md
git commit -m "Update tea gallery"
git push origin main
git subtree push --prefix dist origin gh-pages
```

[GitHub Pages 官方配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。本地验收截图保存在未提交的 `evidence/`。
