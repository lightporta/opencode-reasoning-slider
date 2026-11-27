# Better Reasoning Slider — OpenCode Desktop

为 **OpenCode Desktop 2.3.0** 重新实现的 Codex 风格推理等级滑条。
参考 [Bai-2008/dsh-better-panel](https://github.com/Bai-2008/dsh-better-panel) 的交互理念，独立编写 OpenCode 原生实现；不加载 DSH 代码，不修改宿主文件，不注入 DOM（只调整自己那颗胶囊的位置）。

## 使用

打开一个已有会话，**输入框底栏里原本「provider/model」的位置现在就是「模型名 · 推理档位」胶囊**（原生模型芯片与变体芯片已隐藏，胶囊接管这一格）。

- 连续拖动蓝紫滑条，松手或停顿 260ms 后写回当前档位。
- 点击档位标签，或聚焦滑条后用方向键 / Home / End 调整。
- 点击模型卡片：服务商 → 模型列表，支持搜索。切模型不关闭面板，默认选择中间档（偶数档取偏高一档）。
- 「恢复默认」交还模型默认行为，**不等于最低档或关闭思考**。
- 点击面板外关闭；Escape 先退出服务商 / 模型选择，再交给宿主关闭浮层。
- 也可在命令面板搜索「推理等级」，或使用 `/reasoning` 打开对话框。

## OpenCode 适配

- 原生 `ComposerPill.menu` 扩展；宿主管理浮层定位、焦点和关闭。
- **接管原生模型切换**：胶囊在位的会话里，样式表让原生「provider/model」按钮（`data-action="composer-model"`，对话框/抽屉两种形态都覆盖）保位不可见，并隐藏紧跟其后的变体芯片（原生推理档）；`gui.tsx` 每帧量取这一格的坐标，把胶囊绝对定位过去——底栏布局不跳，胶囊就长在输入框里。接管规则用 `:has()` 锚定本插件胶囊自身，草稿/主页/子代理会话没有胶囊则不生效；宿主改版导致钩子失配时最坏结果是胶囊退回输入框上方、原生控件照常显示（fail-open）。
- 档位来自当前会话服务器的 `data.location.model`，按宿主顺序展示，不假设固定四档。
- 通过 `composer.setModel()` / `setVariant()` 切换，原生菜单同步，设置由宿主管理。
- 拖动期间换会话、换模型或通过原生菜单改档，会取消旧的延迟写入。
- 无 variants 不显示假滑条；单档不能拖动；错误可见且可重试。
- 使用宿主主题令牌，支持系统 reduced-motion。
- **仅 Desktop GUI，没有 server / TUI 入口，不修改 `cli.json`。**
- 无运行时 npm 依赖，不读取凭据，不改写提示词，不发起模型请求。

当前 GUI API 不提供替换原生模型选择器的插槽（OpenCode 没有像 DSH `conversation.input.model` 那样的 single 槽）。于是接管分两步：样式表让原生模型芯片保位不可见、隐藏紧随其后的变体芯片；运行时逐帧量取它的位置，把自家胶囊绝对定位到这一格——底栏布局不动，视觉上就是「胶囊在输入框里」。宿主改版导致钩子失配时 fail-open：胶囊退回输入框上方，原生芯片照常显示。键盘命令 / 命令面板里的原生模型选择仍然可用，作为兜底入口。
主页、尚未创建会话的草稿以及子代理会话没有可用 Composer API，不显示胶囊，原生按钮在这些场景保持原样。档位影响后续请求，不改变正在运行的生成。
自定义 variants 也可能表示速度等模式：插件保留原始 ID 与宿主顺序，不擅自解释为推理 token 数。

## 本机安装位置

- 源码：`~/Documents/Github-Projects/opencode-reasoning-slider/`
- Desktop 运行包：`~/.local/share/opencode/custom-plugins/better-reasoning-slider/`
- 注册配置：`~/.config/opencode/opencode.json` 的 `plugins` 数组。

安装包仅含清单和预构建 GUI bundle，与开发目录分开，避免开发依赖、预览和测试产生的变动触发宿主重载。
安装前已备份全局配置，名称以 `opencode.json.bak-before-reasoning-slider-` 开头；其余配置保持不变。

## 开发与更新

```sh
npm ci --ignore-scripts
npm test
npm run typecheck
npm run install:desktop
```

`install:desktop` 构建并更新运行包，不改全局配置。首次安装须在全局配置中添加运行包绝对路径：

```json
{
  "plugins": ["/Users/your-name/.local/share/opencode/custom-plugins/better-reasoning-slider"]
}
```

保留已有数组条目。OpenCode 会热加载；如界面未刷新可使用 `/reload`，不必改 CLI 配置。

## 验证

- `npm test`：19 项核心测试，覆盖 0/1/2/4/6/8/15 档、去抖、取消、外部改档、写入失败，以及接管样式与胶囊 `aria-label` 的一致性。
- `npm run typecheck`：针对 `@opencode/plugin@2.2.7` SDK 校验。
- `npm run build`：使用官方 GUI Vite preset，单个 CommonJS bundle，Solid / SDK 由宿主提供。
- `npm run preview`：启动同一生产面板的测试宿主（不是另一份 UI）。
- 预览运行时执行 `npm run test:ui`：Chrome 无头交互测试，含深浅主题截图、窄屏和 reduced-motion。
  默认使用 macOS Google Chrome，可用 `CHROME_PATH` 指定其他可执行文件。
- 安装后 API 确认 `features: { gui: true }`、`state.status: active`，并校验宿主提供的 bundle 与构建产物逐字节一致。

界面自动化使用模拟 Composer 适配器，不会发送付费模型请求；不等同于逐个服务商的远程推理效果验证。
`npm audit --omit=dev`：0 漏洞；开发 SDK 的间接依赖仍有 moderate 级审计提示，它们不进入运行包。

## 卸载

从全局 `opencode.json` 的 `plugins` 中仅删除此插件的路径即可，保留其他条目。无需修改 CLI 设置。

## 致谢

视觉与交互灵感：Codex、[dsh-better-panel](https://github.com/Bai-2008/dsh-better-panel) 及其上游 [dsh-codex-effort-slider](https://github.com/Microqian2th/dsh-codex-effort-slider)。代码为面向 OpenCode V2 SDK 的独立实现。
