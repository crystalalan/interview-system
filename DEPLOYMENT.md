# Railway 部署指南

## 准备工作

### 1. 创建 MySQL 数据库
1. 登录 [Railway](https://railway.app)
2. 创建新项目
3. 添加 MySQL 服务
4. 记录数据库连接信息

### 2. 部署步骤

#### 方法一：通过 GitHub（推荐）
1. 将代码上传到 GitHub 仓库
2. 在 Railway 中选择 "Deploy from GitHub repo"
3. 选择你的仓库
4. Railway 会自动检测到 Node.js 项目并部署

#### 方法二：通过 Railway CLI
```bash
# 安装 Railway CLI
npm install -g @railway/cli

# 登录 Railway
railway login

# 在项目目录中初始化
railway init

# 部署
railway up
```

### 3. 配置环境变量
在 Railway 项目设置中添加以下环境变量：

```
DB_HOST=你的MySQL主机地址
DB_USER=你的MySQL用户名
DB_PASSWORD=你的MySQL密码
DB_NAME=interview_system
DB_PORT=3306
JWT_SECRET=你的JWT密钥（随机字符串）
PORT=3000
```

### 4. 获取环境变量值
在 Railway MySQL 服务页面可以找到：
- `MYSQL_HOST` → 复制到 `DB_HOST`
- `MYSQL_USER` → 复制到 `DB_USER`
- `MYSQL_PASSWORD` → 复制到 `DB_PASSWORD`
- `MYSQL_PORT` → 复制到 `DB_PORT`

### 5. 生成 JWT 密钥
```bash
# 在终端运行生成随机密钥
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## 部署后验证

1. 访问你的 Railway 应用 URL
2. 尝试注册新用户
3. 使用管理员账户登录：
   - 用户名: `admin`
   - 密码: `admin123`

## 故障排除

### 常见问题
1. **数据库连接失败**
   - 检查环境变量是否正确设置
   - 确保 MySQL 服务正在运行

2. **应用无法启动**
   - 检查 Railway 日志
   - 确保所有依赖都在 package.json 中

3. **前端无法连接后端**
   - 检查 config.js 中的 API_BASE_URL
   - 确保 CORS 配置正确

### 查看日志
在 Railway 项目页面点击 "View Logs" 查看详细错误信息。

## 本地开发

1. 复制 `.env.example` 为 `.env`
2. 填写你的数据库配置
3. 安装依赖：`npm install`
4. 启动服务器：`npm run dev`
5. 访问 `http://localhost:3000`

## 数据库结构

系统会自动创建以下表：
- `users`: 用户信息表
- `applications`: 面试申请表

默认管理员账户会在首次启动时自动创建。