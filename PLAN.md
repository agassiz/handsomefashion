# 新品牌潮牌定制官网（参考 Rainbow Touches 布局）建设与部署计划

> **项目定位**：参考 `rainbowtouches.com` 的信息架构、深色工业街头风视觉体系与 B2B 定制转化动线，搭建独立新品牌外贸官网核心骨架（不含原站版权内容与素材，所有品牌信息、产品、文章、图片均支持后续自助扩展与替换）。
> **默认占位品牌**：`Handsome Fashion`（集中配置于 `src/data/site.ts`，随时可一键替换）
> **技术栈**：Astro 5 (Static SSG) + Tailwind CSS v4 (`@tailwindcss/vite`) + TypeScript + Astro Content Layer API (`src/content.config.ts`)
> **部署与询盘后端**：GitHub + Cloudflare Pages + Cloudflare Pages Functions (`/api/inquiry`) + Resend + Cloudflare Turnstile（+ 后续图片量增长后可选接入 Cloudflare R2）

---

## 一、 核心架构原则与关键修正

1. **版权安全与零爬虫**：不抓取、不复用参考站点的文案、工厂实拍、合作品牌 Logo 与资质证书；使用原创结构化占位文案与本地 SVG/占位图，预留清晰的图片目录供替换为自有实拍素材。
2. **核心骨架 + 极简自助扩展**：
   - **产品扩展**：在 `src/content/products/` 新增一个 `.md` 文件即可自动出现在产品总览、对应分类页、详情页与 `sitemap`。
   - **文章扩展**：在 `src/content/news/` 新增一个 `.md` 文件即可自动出现在新闻列表、分类筛选、详情页与 `sitemap`。
   - **内页扩展**：在 `src/content/pages/` 新增或编辑 `.md` 的 `blocks` 积木数组即可拼装或新增标准图文内页。
   - **品牌与分类配置**：品牌信息集中于 `src/data/site.ts`，导航集中在 `src/data/navigation.ts`，分类枚举集中在 `src/data/categories.ts`。
3. **路由无冲突设计**：产品分类路由设为 `/products/category/[category]/`，单品详情设为 `/products/[slug]/`，避免 Astro 同级动态参数冲突。
4. **图片自动优化**：使用 Astro 5 原生 `astro:assets` + Content Collections `image()` 校验，构建时自动通过内置 Sharp 压缩输出 WebP，无需额外维护手动压缩脚本。
5. **安全询盘闭环**：前端静态页 + Cloudflare Pages Functions (`functions/api/inquiry.ts`)，在服务端完成字段校验、蜜罐拦截、Cloudflare Turnstile 人机校验，并通过原生 `fetch` 调用 Resend REST API 发送邮件通知（无需额外 Node polyfill，零泄漏 API Key）。
6. **首期语言边界**：先构建高质量英文主站，不放无效的假语言下拉菜单，目录与配置层预留 Astro `i18n` 扩展能力。

---

## 二、 核心页面清单与路由映射

| 路由模式 | 对应板块与功能 | 模板文件 | 数据来源 |
| :--- | :--- | :--- | :--- |
| `/` | 首页（9 大视觉区块：Hero 轮播、4 项核心优势、定制案例展示、合作品牌滚动墙、主推系列专题、Mission/News 栏、工厂视频懒加载、5 类客户阶段方案、OEM/Private Label 双栏与 CTA） | `src/pages/index.astro` | `src/data/homeData.ts` + `products` + `news` |
| `/products/` | 产品中心总览（支持前端分类筛选与关键词搜索） | `src/pages/products/index.astro` | `src/content/products/*.md` |
| `/products/category/[category]/` | 产品分类页（如 Men's / Women's / Kids' / Jersey，由 `src/data/categories.ts` 自动驱动） | `src/pages/products/category/[category].astro` | `src/content/products/*.md` |
| `/products/[slug]/` | 单品详情页（多图相册、面料/工艺/MOQ 规格表、加入心愿单按钮、单品快捷询盘表单） | `src/pages/products/[slug].astro` | `src/content/products/*.md` |
| `/[...slug]/` | **DESIGN 板块**：Design Ability、Fabric、Craft、Garment Accessories<br>**SERVICE 板块**：Solution、Service Support、Private Customization、Catalog Download、Order Tracking（提交查单表单）、Price Explanation、FAQ<br>**ABOUT US 板块**：About Us、Manufacturing、Certification | `src/pages/[...slug].astro` | `src/content/pages/*.md`（`blocks` 积木数组驱动） |
| `/blog/`<br>`/blog/[slug]/` | 博客与动态列表（支持 Product News / Company News / Customer Visit / Trade Show 筛选）及文章详情页 | `src/pages/blog/index.astro`<br>`src/pages/blog/[slug].astro` | `src/content/news/*.md` |
| `/contact/` | 完整定制询盘页（接入 Turnstile + `/api/inquiry`） | `src/pages/contact.astro` | `functions/api/inquiry.ts` |
| `/wishlist/` | 心愿单汇总页（读取 `localStorage` 收藏商品，支持改数量、删条目并一键打包询盘） | `src/pages/wishlist.astro` | `localStorage` + `functions/api/inquiry.ts` |

---

## 三、 目标工程目录结构

```text
handsomefashion/
├── PLAN.md                              # 本执行计划
├── astro.config.mjs                     # Astro 5 配置（output: 'static' + @tailwindcss/vite + @astrojs/sitemap）
├── package.json
├── tsconfig.json
├── wrangler.toml                        # Cloudflare Pages 本地联调配置
├── .dev.vars.example                    # 本地 Pages Functions 环境变量模板（真实密钥放 .dev.vars 且忽略提交）
├── .env.example                         # 前端构建期公开变量模板（如 PUBLIC_TURNSTILE_SITE_KEY）
├── functions/
│   └── api/
│       └── inquiry.ts                   # Cloudflare Pages Function：校验 Turnstile + 表单参数 + 调用 Resend 发信
├── public/
│   ├── _headers                         # Cloudflare Pages 静态资源长效缓存与安全响应头
│   ├── robots.txt                       # SEO 爬虫与 Sitemap 声明
│   └── favicon.svg
└── src/
    ├── styles/
    │   └── global.css                   # Tailwind v4 入口 + 深色工业风设计 Token（颜色/字体/动效）
    ├── assets/
    │   └── images/                      # Astro 自动优化为 WebP 的本地图片资源（按模块分目录）
    │       ├── hero/
    │       ├── products/
    │       ├── brands/
    │       ├── pages/
    │       └── blog/
    ├── content.config.ts                # Astro 5 Content Layer API（glob loader + Zod Schema）
    ├── content/
    │   ├── products/                    # 产品 Markdown 文件（后续直接新增 .md 即可上架）
    │   ├── pages/                       # 核心图文内页 Markdown 文件（blocks 积木驱动）
    │   └── news/                        # 文章/新闻 Markdown 文件（后续直接新增 .md 即可发文）
    ├── data/
    │   ├── site.ts                      # 品牌名、联系信息、社媒、WhatsApp、SEO 默认配置
    │   ├── categories.ts                # 产品分类与文章分类统一定义
    │   ├── navigation.ts                # 顶部多级导航与 Footer 四列链接树
    │   └── homeData.ts                  # 首页各区块结构化文案与配置
    ├── lib/
    │   └── wishlist.ts                  # 客户端 localStorage 心愿单读写与自定义事件同步工具
    ├── layouts/
    │   ├── BaseLayout.astro             # 全局 HTML 外壳、SEO/OG Meta、全局外壳组件挂载
    │   └── InnerPageLayout.astro        # 内页通用布局（PageHero + 面包屑 + 侧边快捷询盘卡）
    ├── components/
    │   ├── global/
    │   │   ├── Navbar.astro             # 顶部固定导航（桌面 Mega Menu + 移动端抽屉）
    │   │   ├── Footer.astro             # 四列导航 + 联系信息卡 + 社媒外链 + 版权
    │   │   ├── FloatingBar.astro        # 右下角悬浮栏（WhatsApp/邮箱快捷入口、Wishlist 实时角标、回顶部）
    │   │   └── CookieBanner.astro       # GDPR Cookie 偏好设置弹窗（持久化至 localStorage）
    │   ├── forms/
    │   │   └── InquiryForm.astro        # 通用询盘表单（支持 contact/product/wishlist/tracking 四种模式 + Turnstile + 防重复提交 + 明确状态反馈）
    │   ├── home/
    │   │   ├── HeroSlider.astro
    │   │   ├── FeatureStrip.astro
    │   │   ├── CaseOverview.astro
    │   │   ├── BrandMarquee.astro
    │   │   ├── FeaturedCollection.astro # 主推系列（参考原站 Jersey 专题）
    │   │   ├── MissionNewsBar.astro
    │   │   ├── AboutVideoSection.astro  # 工厂介绍 + 视频懒加载 Facade
    │   │   ├── SolutionsGrid.astro
    │   │   └── ServiceSplit.astro
    │   ├── blocks/                      # 内页通用积木组件
    │   │   ├── PageHero.astro
    │   │   ├── ZigZagSection.astro
    │   │   ├── CardGrid.astro
    │   │   ├── CertificateGallery.astro
    │   │   ├── FaqAccordion.astro
    │   │   ├── ResourceDownload.astro
    │   │   ├── OrderTrackingForm.astro  # 订单追踪提交表单（走 /api/inquiry tracking 模式）
    │   │   └── CtaBanner.astro
    │   └── product/
    │       ├── ProductCard.astro
    │       ├── ProductGallery.astro
    │       └── WishlistButton.astro
    └── pages/
        ├── index.astro
        ├── contact.astro
        ├── wishlist.astro
        ├── [...slug].astro
        ├── products/
        │   ├── index.astro
        │   ├── category/
        │   │   └── [category].astro
        │   └── [slug].astro
        └── blog/
            ├── index.astro
            └── [slug].astro
```

---

## 四、 分阶段实施路线图（Milestones）

### 阶段 1：Astro 5 工程初始化、设计 Token 与 Content Collections 底座
* **任务目标**：搭建零报错的 Astro 5 + Tailwind CSS v4 + TypeScript 工程，建立强类型内容契约与集中化品牌配置。
* **核心动作**：
  1. 初始化 Astro 5 项目，安装 `tailwindcss`、`@tailwindcss/vite`、`@astrojs/sitemap`、`@cloudflare/workers-types`。
  2. 配置 `astro.config.mjs`（`output: 'static'`、集成 `@tailwindcss/vite` 与 `@astrojs/sitemap`、预留 `site` 域名配置）。
  3. 建立 `src/styles/global.css`，定义深色工业街头风设计 Token（主背景 `#111827`、卡片面 `#182232`、边框 `#263244`、荧光黄绿强调色 `#C5D82E`、文字层级与响应式排版变量）。
  4. 创建 `src/content.config.ts`（使用 Astro 5 `glob` loader + Zod）：
     * `products`：`title`、`sku`、`category`（关联分类枚举）、`images`、`moq`、`fabric`、`craft`、`leadTime`、`summary`、`featured`、`order`、`draft`
     * `pages`：`title`、`subtitle`、`section`（`design | service | about`）、`heroImage`、`seoDescription`、`blocks`（辨别联合类型数组，支持 `zigzag` / `grid` / `certificates` / `faq` / `download` / `tracking` / `cta` / `richText`）
     * `news`：`title`、`category`（`product-news | company-news | customer-visit | trade-show`）、`publishDate`、`coverImage`、`summary`、`draft`
  5. 创建 `src/data/site.ts`、`src/data/categories.ts`、`src/data/navigation.ts` 与 `.env.example` / `.dev.vars.example`。
* **验收标准**：`npx astro sync && npx astro check` 零报错。

### 阶段 2：全局外壳与跨页面交互组件
* **任务目标**：完成全站统一布局、导航交互、心愿单客户端状态工具与 Cookie 合规弹窗。
* **核心动作**：
  1. 开发 `src/lib/wishlist.ts`：封装 `localStorage` 的增/删/改数量/清空逻辑，并通过 `window.dispatchEvent(new CustomEvent('wishlist:updated'))` 保持页面按钮与右下角悬浮角标实时同步。
  2. 开发 `BaseLayout.astro`：统一输出 `<title>`、`<meta description>`、Canonical URL、Open Graph 标签并挂载全局组件。
  3. 开发 `Navbar.astro`：桌面端支持悬停/点击多级下拉菜单，移动端支持无障碍汉堡抽屉菜单，当前路由高亮。
  4. 开发 `Footer.astro`：四列导航（DESIGN / SERVICE / ABOUT US / PRODUCT）+ 联系方式 + 社媒图标 + 版权信息（数据全读自 `site.ts` / `navigation.ts`）。
  5. 开发 `FloatingBar.astro`：WhatsApp / 联系入口、实时心愿单数量角标、平滑返回顶部按钮。
  6. 开发 `CookieBanner.astro`：支持 `Necessary`（必选）、`Analytics`、`Preferences`、`Marketing` 偏好保存至 `localStorage`。
* **验收标准**：在 1440px 与 375px 视口下验证导航折叠、下拉层级、Cookie 持久化与 Wishlist 角标更新无报错、无遮挡。

### 阶段 3：首页 9 大区块还原（`src/pages/index.astro`）
* **任务目标**：以新品牌占位内容 100% 还原目标站的首页视觉节奏、排版层次与动效。
* **核心动作**：
  1. 编写 `src/data/homeData.ts`，并准备一套高质量统一风格的本地占位图（SVG/WebP，放在 `src/assets/images/`，后续直接同名替换即可）。
  2. 实现 9 个首页区块组件：`HeroSlider`、`FeatureStrip`、`CaseOverview`、`BrandMarquee`（双排无缝 CSS 滚动）、`FeaturedCollection`（自动拉取 `featured: true` 的样例产品）、`MissionNewsBar`（自动拉取最新文章）、`AboutVideoSection`（点击播放才加载视频 iframe 的懒加载 Facade）、`SolutionsGrid`（5 类品牌发展阶段方案）、`ServiceSplit`（OEM vs Private Label 双栏 + CTA）。
  3. 组装 `src/pages/index.astro`。
* **验收标准**：`npm run build` 通过；桌面与移动端首屏渲染无布局错位、无控制台报错。

### 阶段 4：产品中心、积木内页引擎、博客与业务功能页
* **任务目标**：打通全部二级、三级页面与可复用样例数据，验证“新增 Markdown 即自动生效”的扩展链路。
* **核心动作**：
  1. **产品系统**：
     * `/products/`：展示全部产品，支持按分类 tab 与关键字即时筛选。
     * `/products/category/[category]/`：按 `categories.ts` 自动生成分类页。
     * `/products/[slug]/`：多图缩略图切换相册、规格参数表（MOQ/面料/工艺/交期）、加入/移出心愿单按钮、嵌入单品快捷询盘表单。
     * 内置 6–8 个覆盖不同分类的样例产品 `.md`（如 Heavyweight Acid Wash Hoodie、Oversized Boxy Tee、Custom Mesh Football Jersey 等）。
  2. **积木内页引擎**：
     * 实现 `InnerPageLayout.astro` 与 `blocks/` 下全部 8 个积木组件。
     * 实现 `src/pages/[...slug].astro`，自动渲染 `src/content/pages/` 下的 14 个核心内页（覆盖 Design / Service / About 全部导航链接，确保零 404）。
  3. **博客系统**：
     * 实现 `/blog/`（支持 4 分类筛选）与 `/blog/[slug]/`，内置 4 篇对应四分类的样例文章 `.md`。
  4. **独立功能页**：
     * `/contact/`：完整定制询盘页。
     * `/wishlist/`：读取 `localStorage` 商品列表，支持调整预估采购数量、移除商品，一键带商品清单提交询盘。
* **验收标准**：点击顶部导航与页脚的每一个链接均可正常访问，无 404 死链；`npx astro check && npm run build` 零报错。

### 阶段 5：Cloudflare Pages Functions（Resend + Turnstile）与部署上线
* **任务目标**：完成真实可用的安全询盘后端，打通本地联调与 Cloudflare Pages 生产部署。
* **核心动作**：
  1. 编写 `functions/api/inquiry.ts`：
     * 仅允许 `POST` 请求，校验 JSON 体积与必填字段（`name`、`email`、`message`、`type` 等，缺失显式返回 `400`）。
     * 检查隐藏蜜罐字段（防基础机器人）。
     * 调用 `https://challenges.cloudflare.com/turnstile/v0/siteverify` 校验 `turnstileToken`（验证 `TURNSTILE_SECRET_KEY`）。
     * 按 `type`（`contact` / `product` / `wishlist` / `tracking`）格式化安全转义后的 HTML/纯文本邮件正文，通过 `fetch('https://api.resend.com/emails')` 发送至 `INQUIRY_TO_EMAIL`（发件人 `INQUIRY_FROM_EMAIL` 需在 Resend 完成域名验证）。
     * 日志中严禁打印密钥或敏感信息，返回清晰的成功/失败 JSON 给前端展示可见提示。
  2. 开发 `src/components/forms/InquiryForm.astro`：集成 Cloudflare Turnstile 小组件、提交中按钮禁用防重复提交、成功/失败明确提示，以及本地未配置密钥时的清晰提示。
  3. 添加 `public/_headers`（静态资源缓存策略 + 安全头）与 `public/robots.txt`。
  4. 使用 `npm run build` + `npx wrangler pages dev dist` 验证静态页面和 `/api/inquiry` 接口联调。
  5. **Cloudflare Pages 生产配置清单**：
     * 构建命令：`npm run build`，输出目录：`dist`
     * 生产环境变量（Cloudflare Dashboard -> Pages -> Settings -> Environment variables）：
       * `PUBLIC_TURNSTILE_SITE_KEY`（构建期注入前端）
       * `TURNSTILE_SECRET_KEY`（运行时 Secret）
       * `RESEND_API_KEY`（运行时 Secret）
       * `INQUIRY_FROM_EMAIL`（已验证域名发件邮箱，如 `noreply@yourdomain.com`）
       * `INQUIRY_TO_EMAIL`（业务收件邮箱）
     * 绑定自定义域名，开启 Always Use HTTPS，向 Google Search Console 提交 `sitemap-index.xml`。
* **验收标准**：生产构建零警告错误；表单提交经 Turnstile 验证后通过 Resend 正常送达收件箱；非法请求或无效 token 被准确拦截返回 400/403。

---

## 五、 后续自主添加内容速查

* **新增一个产品**：将产品图片放到 `src/assets/images/products/<slug>/`，在 `src/content/products/` 复制任意样例 `.md` 并修改 frontmatter（标题、SKU、分类、图片相对路径、MOQ、面料、工艺）即可。
* **新增一篇文章**：将封面图放到 `src/assets/images/blog/`，在 `src/content/news/` 新建 `.md` 文件填写标题、分类、发布日期和正文即可。
* **新增或调整产品分类**：在 `src/data/categories.ts` 增加一项分类配置，并在 `src/data/navigation.ts` 加上入口链接，构建时自动生成 `/products/category/<id>/`。
* **修改全站品牌名与联系方式**：只需修改 `src/data/site.ts` 一处，全站导航、页脚、悬浮栏、SEO 标题同步生效。

---

## 六、 分步执行指令（可逐阶段推进）

### Task 1：初始化 Astro 5 工程与数据底座
```text
按照 PLAN.md 的“阶段 1”初始化 Astro 5 + Tailwind CSS v4 + TypeScript 项目：
1. 安装 astro、tailwindcss、@tailwindcss/vite、@astrojs/sitemap、@cloudflare/workers-types，配置 astro.config.mjs（output: 'static'）。
2. 建立 src/styles/global.css 设计 Token、src/content.config.ts（Astro 5 glob loader + Zod schemas）、src/data/site.ts、src/data/categories.ts、src/data/navigation.ts 以及 .env.example、.dev.vars.example、wrangler.toml。
3. 执行 npx astro sync && npx astro check 验证零报错。
```

### Task 2：实现全局外壳与跨页面交互组件
```text
按照 PLAN.md 的“阶段 2”实现全站外壳组件：
1. 编写 src/lib/wishlist.ts（localStorage 心愿单状态与自定义事件同步）。
2. 编写 src/layouts/BaseLayout.astro 与 src/components/global/ 下的 Navbar、Footer、FloatingBar、CookieBanner。
3. 执行 npx astro check && npm run build 并在桌面/移动视口验证交互与样式。
```

### Task 3：实现首页 9 大区块
```text
按照 PLAN.md 的“阶段 3”实现首页：
1. 准备 src/data/homeData.ts 与本地统一风格占位素材（src/assets/images/）。
2. 实现 src/components/home/ 下的全部 9 个首页区块并组装 src/pages/index.astro。
3. 执行 npm run build 并通过浏览器检查桌面/移动端渲染效果与控制台零报错。
```

### Task 4：实现产品中心、积木内页引擎、博客与功能页
```text
按照 PLAN.md 的“阶段 4”完成全部二级、三级页面：
1. 实现 /products/、/products/category/[category]/、/products/[slug]/ 及 6–8 个样例产品。
2. 实现 InnerPageLayout、8 个 blocks 积木组件、/[...slug].astro 及 14 个核心内页 Markdown。
3. 实现 /blog/、/blog/[slug]/ 及 4 篇样例文章。
4. 实现 /contact/ 与 /wishlist/ 页面（先对接统一 InquiryForm 组件）。
5. 执行 npx astro check && npm run build 并检查全站无 404 死链。
```

### Task 5：实现 Cloudflare Pages Functions（Resend + Turnstile）并完成联调验收
```text
按照 PLAN.md 的“阶段 5”完成后端询盘接口与部署配置：
1. 编写 functions/api/inquiry.ts，实现字段校验、蜜罐防刷、Turnstile 服务端验证与 Resend API 发信。
2. 完善 InquiryForm.astro 与 Turnstile 前端集成、防重复提交与状态提示。
3. 添加 public/_headers 与 public/robots.txt。
4. 运行 npm run build 与本地接口验证，确认全链路无报错。
```
