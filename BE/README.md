# 数字员工平台 · 后端

Spring Boot 3.3.5 + Java 17 + MyBatis-Plus 3.5.7 + PostgreSQL 的登录后端。

本轮只实现了**登录、登录态、退出登录、超级管理员部门选择卡片和创建部门 + 管理员**。数字员工、知识库、任务等主页面业务接口暂未实现。

## 本地启动

数据库连接读取 `digital-employment-bootstrap/src/main/resources/application-local.yaml`，默认连接本机：

```text
数据库：digital_employment_platform
用户：  dep_app
密码：  dep_app_dev
地址：  127.0.0.1:5432
```

可通过 `DB_URL`、`DB_USERNAME`、`DB_PASSWORD` 覆盖。启动类为 `com.digital.employment.DigitalEmploymentApplication`，默认端口 `8080`。

```bash
# 需要 Maven 3.9+ / JDK 17+
mvn -DskipTests package
java -jar digital-employment-bootstrap/target/digital-employment-bootstrap-1.0.0-SNAPSHOT.jar
```

本地演示超级管理员：

```text
邮箱：  super@company.cn
密码：  superadmin123
```

该账号由 `V3__seed_super_admin.sql` 写入，仅用于本地演示；生产环境应替换密码或移除种子数据。

## 数据库迁移

Flyway 脚本位于 `digital-employment-bootstrap/src/main/resources/db/migration/`：

| 版本 | 内容 |
| --- | --- |
| `V1__init_schema.sql` | 原有核心表结构的基线 |
| `V2__authentication.sql` | `users.is_super_admin`、`users.last_login_at`、`auth_sessions`、部门名称不区分大小写唯一索引 |
| `V3__seed_super_admin.sql` | 插入本地演示超级管理员 |
| `V4__digital_employee_memory.sql` | `digital_employees.soul`，以及长期记忆表 `digital_employee_memories` |

项目已有的本地数据库是从 `db/schema.sql` 创建的，没有 Flyway 历史表，因此配置了：

```yaml
spring.flyway.baseline-on-migrate: true
spring.flyway.baseline-version: 1
```

首次启动时会把现有结构标记为 V1 基线，再执行 V2、V3。空数据库则会直接按顺序执行 V1、V2、V3。

## 接口约定

基础地址：`http://127.0.0.1:8080`

接口返回统一的 `Result`：

```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

- `code` 与 HTTP 状态码保持一致。
- 受保护接口使用请求头：`Authorization: Bearer <token>`。
- 允许本地前端来源：`http://127.0.0.1:5173`、`http://localhost:5173`，以及 `localhost`、`127.0.0.1` 的任意端口和常见 `192.168.*.*` 局域网开发地址。可分别用 `CORS_ALLOWED_ORIGINS`、`CORS_ALLOWED_ORIGIN_PATTERNS` 覆盖。
- 登录会话有效期默认 7 天（`app.auth.session-ttl-days`）。
- 数据库只保存 token 的 SHA-256 摘要；原始 token 只在登录响应中返回一次。退出登录后 token 立即失效。

## 接口列表

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | 公开 | 超级管理员或部门管理员登录 |
| `GET` | `/api/auth/me` | 已登录 | 恢复当前账号，并返回下一步页面 |
| `POST` | `/api/auth/logout` | 已登录 | 撤销当前 token |
| `GET` | `/api/departments` | 超级管理员 | 部门选择卡片列表 |
| `POST` | `/api/departments` | 超级管理员 | 创建部门并同时创建对应的部门管理员 |
| `GET` | `/api/health` | 公开 | 健康检查 |

### `POST /api/auth/login`

```json
{
  "email": "super@company.cn",
  "password": "superadmin123"
}
```

成功响应：

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "token": "…",
    "tokenType": "Bearer",
    "expiresAt": "2026-12-28T22:37:10.347729",
    "user": {
      "id": "…",
      "name": "平台管理员",
      "email": "super@company.cn",
      "role": "SUPER_ADMIN",
      "department": null
    },
    "next": "ONBOARDING"
  }
}
```

`next` 决定前端下一步：

| 值 | 含义 |
| --- | --- |
| `ONBOARDING` | 超级管理员且还没有部门：直接进入首次设置 |
| `DEPARTMENT_PICKER` | 超级管理员且已有部门：进入部门卡片选择页 |
| `WORKSPACE` | 部门管理员或成员：直接进入所属部门工作区 |

部门管理员登录后，`user.role` 为 `ADMIN`，`user.department` 为 `{ "id": "…", "name": "…" }`。

### `GET /api/auth/me`

返回 `data: { "user": UserProfile, "next": "ONBOARDING | DEPARTMENT_PICKER | WORKSPACE" }`，用于刷新后恢复登录态。

### `POST /api/auth/logout`

无需请求体。成功后当前 token 被撤销，再用该 token 访问会得到 `401`。

### `GET /api/departments`

仅超级管理员可访问。返回部门卡片数组：

```json
[
  {
    "id": "…",
    "name": "产品研发部",
    "createdAt": "2026-12-21T22:37:18.503557",
    "memberCount": 1,
    "employeeCount": 0,
    "adminName": "张三",
    "adminEmail": "zhangsan@example.com"
  }
]
```

部门管理员访问此接口返回 `403`。

### `POST /api/departments`

仅超级管理员可访问。创建部门、新的管理员用户、以及 `admin` 成员关系，整个过程在一个事务中完成。

```json
{
  "name": "产品研发部",
  "adminName": "张三",
  "adminEmail": "zhangsan@example.com",
  "password": "password123"
}
```

成功时 `data` 与上方部门卡片对象一致。校验失败返回 `400`；部门名称或管理员邮箱已存在返回 `409`。

## 常见状态码

| HTTP 状态 | 场景 |
| --- | --- |
| `400` | 参数校验失败、请求体格式错误 |
| `401` | 未登录、token 过期或已撤销、邮箱或密码不正确 |
| `403` | 没有接口权限、账号停用、没有可用部门、部门管理员访问超级管理员接口 |
| `409` | 部门名称重复、管理员邮箱重复 |
| `500` | 未预期的服务端错误 |

## 附：快速验证

```bash
# 超级管理员登录
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"super@company.cn","password":"superadmin123"}'

# 读取部门卡片（换成登录返回的 token）
curl http://127.0.0.1:8080/api/departments \
  -H 'Authorization: Bearer <token>'

# 创建部门 + 管理员
curl -s -X POST http://127.0.0.1:8080/api/departments \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"name":"产品研发部","adminName":"张三","adminEmail":"zhangsan@example.com","password":"password123"}'
```

前端登录、退出、部门列表和创建部门 + 管理员已经调用这些接口；数字员工、知识库等主页面接口尚未实现，前端仍使用本地演示数据。

## 数字员工的 soul 与长期记忆

`V4` 迁移做了两件事：

- `digital_employees.soul`：Markdown 文本，记录数字员工的使命、性格、语气和行为边界，长度不超过 4000 字符。它与 `system_prompt`（工作说明）一起放入提示词。
- `digital_employee_memories`：一条长期记忆一行，按数字员工归属；`subject_user_id` 为空表示该员工的通用记忆，有值表示只属于该用户。

对应的 Java 代码：

| 层 | 位置 |
| --- | --- |
| 实体 | `model.entity.DigitalEmployee`（新增 `soul`）、`model.entity.DigitalEmployeeMemory` |
| 枚举与入参/出参 | `model.enums.MemoryType`、`model.enums.MemoryStatus`、`model.dto.memory.CreateMemoryRequest`、`model.dto.memory.MemoryRecord` |
| Mapper | `dao.mapper.DigitalEmployeeMemoryMapper` |
| Service | `service.DigitalEmployeeMemoryService` 及其实现 |

Service 提供新增、查询可见记忆、查询全部记忆、召回、归档、替代六个操作，每个操作都要求传入 `departmentId`，只会处理该部门内的数据。召回时按“相关程度 + 新近程度 + 重要程度”排序，目前没有向量检索。

这六个操作目前还没有对应的 HTTP 接口。
