# 一口好心情 · 奶茶品鉴馆

**在线访问：[打开奶茶品鉴馆](https://sakuraloveforever.github.io/milk-tea-gallery/)**

公开仓库：[SakuraLoveForever/milk-tea-gallery](https://github.com/SakuraLoveForever/milk-tea-gallery)

## 图片补全进度

当前 50 杯饮品收录 97 张图片记录：22 杯有 3 张、12 杯有 2 张、7 杯有 1 张、9 杯暂无图片。距离每杯至少 3 张还缺 53 张。本轮从品牌官网、媒体海报和用户实拍等公开网络来源新增 10 张；包含一张媒体转引的蜜雪冰城小程序点单截图，明确标记为媒体转引，并非本次亲自截取。

图片版权属于各自权利人；来源及归属见页面图片来源链接和 `dist/images.json`，不包含在 Motion 的 MIT 许可中。除明确标注的 CC BY-SA 图片外，其余图片尚未核实再分发许可，公开展示不代表已获商业使用授权。

静态、可直接部署的个人茶饮评分网页。原始数据来自 [腾讯文档](https://docs.qq.com/sheet/DQVVTeVF6UEdPeU5T)，抓取快照为 **2026-12-03**。50 条评分、14 个品牌、5 杯满分，平均分 3.788（页面展示 3.79）。古茗保留品牌入口，但原表没有评分记录。

## 运行

无需安装项目依赖或构建。使用 HTTP 服务，避免浏览器对 `file://` 模块与 fetch 的限制：

```powershell
C:/Python314/python.exe -m http.server 4173 --bind 127.0.0.1 --directory dist
```

打开 <http://127.0.0.1:4173>。发布时只需托管 `dist/` 的内容。

## 功能与实现

- 饮品名／品牌搜索、14 品牌筛选、仅满分、评分升降序和原表顺序；同分保持原表顺序。
- “今天喝什么”均匀随机抽取当前结果中的一条真实记录；空结果时禁用。
- 原生 `<dialog>` 详情、Escape／关闭按钮／遮罩关闭、焦点恢复、键盘焦点圈和跳过导航。
- 本地 Motion 14.14.0：首屏展开、有限杯体漂浮、卡片进入／退出／FLIP 排序、详情动效。运行时跟随减少动态效果偏好。
- 首屏保留原创 SVG／CSS 装饰静物。卡片和详情只展示 `images.json` 中 `verified: true` 的对应商品真实图片，并标注每张来源类型和来源链接。缺图显示文字状态，不用插画代替。没有价格、评价文案、账号、埋点或实时同步。
- 原生图片画廊支持一张／多张缩略图、序号、前后切换、方向键和触摸滑动，固定图框及 `object-fit: contain` 保留海报完整；卡片懒加载，详情在打开后加载。网络失败显示文字和重试入口。
- `dist/data.json` 是页面数据；`sources/` 是不可改写的原始证据。使用工作表名作为品牌，柚小宁、萃春疯、喜茶的 A1 复制标题与表名不符，不采用错误标题。

## 测试

本机现有 Node 24、Python 3.14、Python Playwright，以及 Chrome；未安装新的浏览器、框架或运行依赖。

```powershell
node --test tests/data.test.mjs
node --check dist/app.js
node --check dist/data.mjs
# 先启动上面的本地服务，再运行：
$env:PYTHONUTF8='1'
C:/Python314/python.exe tests/browser_test.py
C:/Python314/python.exe tests/contrast_check.py
C:/Python314/python.exe tests/image_gallery_test.py
```

单测逐条对账工作表 ID、行号、名字和原始小数评分，并检查完整分布、稳定排序、搜索、空品牌、满分及随机选取。浏览器测试覆盖所有品牌、搜索、重置、排序、随机当前结果、弹窗焦点环与恢复、快速连续输入、减少动态效果的初始与动态状态、加载错误重试以及 1440／1024／390／320px 页面溢出。

`evidence/` 保存真实浏览器截图和性能样本。性能采样在热加载后执行 30 次过滤／排序和 12 次详情开关，记录 rAF 帧间隔、更新延迟、Long Tasks 和资源传输字节；结果是该机器、该次自动化负载，不代表所有设备或恒定帧率。

## 更新评分

在获得新的源文档快照后，保存新的原始证据，使用 `dist/data.mjs` 的 `normalize(raw)` 生成数据，检查新的统计并更新快照日期及页面说明；运行逐条对账和浏览器测试。当前版本只对应指定快照，**不会向腾讯文档写入，也不会自动同步**。

## 第三方许可

仅复用 Motion 14.14.0 UMD，MIT，完整许可在 `dist/vendor/LICENSE-motion.md`。

- 上游：https://github.com/motiondivision/motion
- 固定资源：https://cdn.jsdelivr.net/npm/motion@14.14.0/dist/motion.js
- 用法：https://motion.dev/docs/quick-start

所有应用脚本、样式、装饰插画和已收录商品图片保留在本地。无运行时 CDN、远程字体和远程商品图片请求。图片保留原始来源与归属，不把媒体收录图称为官方小程序截图。

`tests/image_gallery_test.py` 使用临时网络路由提供明确标记的测试图片，覆盖0／1／3／4张图、来源、失败重试、键盘／触摸、快速切换和移动端。这些fixture从不进入真实数据或图片资产，相关截图文件名含fixture。真实图片覆盖数量由 `dist/images.json` 决定；界面支持多图不代表全部饮品已经收齐三张。


## GitHub Pages 发布

使用 GitHub 官方分支发布，无需构建依赖。Pages 来源为 `gh-pages` 分支根目录；该分支仅包含 `dist/` 的内容。更新网页后执行：

```sh
git add dist README.md
git commit -m "Update tea gallery"
git push origin main
git subtree push --prefix dist origin gh-pages
```

[GitHub Pages 官方配置说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。本地验收截图保存在未提交的 `evidence/`。
