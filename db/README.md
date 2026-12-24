# Local PostgreSQL

本地开发环境已安装 PostgreSQL 19.0（源码编译，路径为
`~/.local/opt/postgresql-19`），可执行文件已软链到 `~/.local/bin`，因此在
当前 shell 的 `PATH` 中可以直接运行 `psql`、`pg_ctl` 等命令。

## 连接信息

应用通过 TCP 连接时使用以下信息（仅本地开发使用）：

| 项 | 值 |
| --- | --- |
| Host | `127.0.0.1` |
| Port | `5432` |
| Database | `digital_employment_platform` |
| User | `dep_app` |
| Password | `dep_app_dev` |
| JDBC URL | `jdbc:postgresql://127.0.0.1:5432/digital_employment_platform` |

超级用户 `bowen` 只配置了本机 Unix socket 的 `trust` 认证，可以用下面的命令管理数据库：

```bash
psql -d digital_employment_platform
```

## 服务管理

数据目录：`~/.local/var/postgresql-19/data`  
日志文件：`~/.local/var/log/postgresql-19/server.log`

```bash
# 当前状态
pg_ctl -D ~/.local/var/postgresql-19/data status

# 启动 / 停止 / 重启
pg_ctl -D ~/.local/var/postgresql-19/data -l ~/.local/var/log/postgresql-19/server.log -w start
pg_ctl -D ~/.local/var/postgresql-19/data -w stop
pg_ctl -D ~/.local/var/postgresql-19/data -l ~/.local/var/log/postgresql-19/server.log -w restart
```

服务已经启动，但不会随登录自动启动；重启电脑后执行上面的 `start` 命令。

## 建表脚本

完整表结构在 [`schema.sql`](./schema.sql)，已应用到 `digital_employment_platform`
数据库。脚本包含：

- `departments`、`users`、`department_members`
- `digital_employees`
- `sessions`
- `messages`
- `parts`
- `session_checkpoints`

`schema.sql` 是一个面向空库的初始化基线脚本，重复执行 `CREATE TABLE` 会失败。

## 登录相关的增量迁移

登录、退出登录和超级管理员需要的数据库变化由后端 Flyway 管理，脚本在
`BE/digital-employment-bootstrap/src/main/resources/db/migration/`：

- `V2__authentication.sql`：给 `users` 增加 `is_super_admin`、`last_login_at`，新增
  `auth_sessions` 表，并增加部门名称不区分大小写唯一索引。
- `V3__seed_super_admin.sql`：插入本地演示超级管理员
  `super@company.cn` / `superadmin123`。

本地库已经应用过这里的基础结构但没有 Flyway 历史表，后端首次启动时会把当前结构
标记为 V1 基线，再执行 V2、V3；如果是空库，则按 V1、V2、V3 全部执行。

连接应用数据库：

```bash
PGPASSWORD=dep_app_dev psql -h 127.0.0.1 -U dep_app -d digital_employment_platform
```
