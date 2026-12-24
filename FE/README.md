# 数字员工平台 · 前端

React 19 + TypeScript + Vite 8 的单页应用。界面按 [docs/ui/design-proposal.md](../docs/ui/design-proposal.md) 的 v0.2 极简方向实现。

登录、登录态、退出、部门卡片列表和“创建部门 + 管理员”已经接入 `BE` 的真实接口；数字员工、知识库、任务等主页面仍使用浏览器本地演示数据。

## 运行

```bash
cd FE
npm install
npm run dev
```

开发地址：<http://127.0.0.1:5173>

先启动后端（默认 <http://127.0.0.1:8080>）；前端会自动请求当前主机名的 `8080` 端口。需要其他地址时，可以设置：

```bash
VITE_API_BASE_URL=http://127.0.0.1:8080
```

后端 CORS 默认允许 `localhost`、`127.0.0.1` 的任意端口和常见 `192.168.*.*` 局域网开发地址，见 `BE/README.md`。

```bash
npm run typecheck   # TypeScript 检查
npm run build       # 类型检查 + 生产构建
npm run preview     # 预览 dist
```

## 已实现页面

| 路由 | 页面 |
| --- | --- |
| 未登录时 | 登录页：超级管理员或部门管理员登录 |
| 超级管理员登录后（无部门） | 首次设置引导：创建部门 → 创建管理员 → 确认完成 |
| 超级管理员登录后（已有部门） | 部门卡片选择页 + 新建部门卡片；点加号进入首次设置引导 |
| `/` | 工作台：员工名册、待处理事项、接下来的任务、最近对话 |
| `/chat`、`/chat/:sessionId` | 对话：新会话白屏、会话列表、消息、工具调用、引用、审批卡片、上下文抽屉 |
| `/employees` | 数字员工列表、搜索、状态筛选 |
| `/employees/new` | 新建数字员工四步向导 |
| `/employees/:employeeId` | 数字员工配置、试聊抽屉 |
| `/knowledge`、`/knowledge/:knowledgeId` | 知识库列表、文档上传/解析进度、试检索、绑定员工、设置 |
| `/connectors`、`/connectors/:connectorId` | 连接器列表、能力开关、执行前确认、重新授权 |
| `/tasks`、`/tasks/:taskId` | 定时任务列表、编辑、试运行、运行记录 |
| `/tasks/new` | 新建定时任务（支持 `?employee=...` 预选执行员工） |
| `/settings/departments` | 部门与成员 |
| `/settings/models` | 模型服务 |
| `/settings/profile` | 当前账号、清空本地演示数据并退出 |

## 当前交互

- 未登录时先进入登录页，登录请求发送到后端的 `POST /api/auth/login`。演示超级管理员账号：`super@company.cn` / `superadmin123`（登录页有“填入账号”按钮）。
- 超级管理员登录后：没有部门时直接进入三步引导；已有部门时进入“选择要进入的部门”卡片页，点部门卡片进入，点虚线“新建部门 +”卡片继续创建部门和管理员。
- 部门管理员使用创建账号时填写的邮箱和密码登录，登录后直接进入自己的部门，不显示部门切换入口。
- 超级管理员进入部门后，可以点击侧边栏当前部门返回选择页。侧边栏底部显示当前账号、角色和退出登录。
- 引导完成后，部门名称会同步到侧边栏、页面标题和设置页；刷新后不会重复出现引导。
- 每个部门分别拥有自己的成员、数字员工、知识库、连接器、定时任务和对话，切换部门时相互隔离。
- 登录账号、部门和管理员姓名/邮箱由后端返回；密码由后端用 BCrypt 哈希保存。
- 刷新或重新打开页面时，前端用本地保存的 token 调用 `GET /api/auth/me` 恢复登录态。
- “设置 → 清空本地数据并退出”会清空本浏览器里的演示工作区并退出登录，不会删除后端的账号和部门。
- 对话可以发送消息并得到按主题生成的演示回复；新会话自动生成标题。
- 示例会话包含思考过程、工具调用、引用来源和待确认的外部操作；允许/取消会持久化。
- 支持复制、重新生成、上下文抽屉、会话搜索、切换数字员工。
- 数字员工可以编辑并保存，也可以用四步向导新建、存草稿或发布。
- 知识库支持新建、上传模拟解析、查看检索命中、绑定/解绑数字员工、改设置。
- 连接器能力可开关，写入类能力开启时默认打开“每次执行前确认”。
- 定时任务可新建、编辑、暂停/启用、试运行并生成运行记录。
- 试聊使用当前草稿，不写入正式会话。
- 弹窗有焦点圈定和 Esc 关闭；图标按钮和表单有可访问名称；支持 `prefers-reduced-motion`。

## 演示数据与后端接入

登录 token 保存在 `localStorage` 的 `dep-platform-auth-token` 下；数字员工、知识库等尚未接后端的工作区数据保存在 `dep-platform-demo-v5` 下。

当前已连接的接口：

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/departments`
- `POST /api/departments`

主页面接入后端时主要替换：

- `src/store.tsx`：当前主页面增删改查状态和登录态都在这里
- `src/data/seed.ts`：本地演示数据
- `src/lib/replies.ts`：目前用规则生成演示回复
- 知识库上传后的 `simulateProcessing` 和任务的“试运行一次”：当前用定时器模拟

## 目录

```text
src/
  App.tsx                 路由
  store.tsx               前端数据状态（localStorage）
  types.ts                领域类型
  styles.css              设计 token 与全部页面样式
  components/             全局壳、弹窗、Toast、试聊抽屉、基础组件
  data/seed.ts            演示数据
  lib/                    时间/任务调度工具与演示回复
  pages/                  各业务页面
```

设计稿在 `docs/ui/`：`wireframe-board-v2.png` 为 v0.2 草图，`design-proposal.md` 为界面方案。

## 当前实现截图

- [登录界面](../docs/ui/implementation-login.png)
- [超级管理员部门选择](../docs/ui/implementation-department-picker.png)
- [无部门首次设置](../docs/ui/implementation-onboarding.png)
- [工作台](../docs/ui/implementation-workbench.png)
- [新会话空白态](../docs/ui/implementation-chat.png)
- [数字员工配置](../docs/ui/implementation-employee.png)
