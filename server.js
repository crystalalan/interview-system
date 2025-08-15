const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // 服务静态文件

// 数据库连接配置
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'interview_system',
    port: process.env.DB_PORT || 3306
};

let db;

// 初始化数据库连接
async function initDatabase() {
    try {
        db = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');
        
        // 创建数据库表
        await createTables();
        
        // 创建默认管理员账户
        await createDefaultAdmin();
        
    } catch (error) {
        console.error('数据库连接失败:', error);
        process.exit(1);
    }
}

// 创建数据库表
async function createTables() {
    // 用户表
    const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            email VARCHAR(100) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            name VARCHAR(100) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            role ENUM('user', 'admin') DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `;
    
    // 申请表
    const createApplicationsTable = `
        CREATE TABLE IF NOT EXISTS applications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            position VARCHAR(50) NOT NULL,
            experience INT NOT NULL,
            education ENUM('bachelor', 'master', 'doctor', 'other') NOT NULL,
            skills TEXT NOT NULL,
            project TEXT NOT NULL,
            motivation TEXT NOT NULL,
            salary DECIMAL(10,2) NOT NULL,
            status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
            submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            reviewed_at TIMESTAMP NULL,
            reviewed_by INT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
        )
    `;
    
    await db.execute(createUsersTable);
    await db.execute(createApplicationsTable);
    console.log('数据库表创建成功');
}

// 创建默认管理员账户
async function createDefaultAdmin() {
    try {
        const [existing] = await db.execute('SELECT id FROM users WHERE username = ?', ['admin']);
        
        if (existing.length === 0) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await db.execute(
                'INSERT INTO users (username, email, password, name, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
                ['admin', 'admin@company.com', hashedPassword, '系统管理员', '13800138000', 'admin']
            );
            console.log('默认管理员账户创建成功');
        }
    } catch (error) {
        console.error('创建管理员账户失败:', error);
    }
}

// JWT 验证中间件
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: '访问令牌缺失' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const [users] = await db.execute('SELECT * FROM users WHERE id = ?', [decoded.userId]);
        
        if (users.length === 0) {
            return res.status(401).json({ message: '用户不存在' });
        }
        
        req.user = users[0];
        next();
    } catch (error) {
        return res.status(403).json({ message: '无效的访问令牌' });
    }
};

// 管理员权限验证中间件
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: '需要管理员权限' });
    }
    next();
};

// 路由

// 用户注册
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password, name, phone } = req.body;
        
        // 检查用户名是否已存在
        const [existingUser] = await db.execute('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
        
        if (existingUser.length > 0) {
            return res.status(400).json({ message: '用户名或邮箱已存在' });
        }
        
        // 加密密码
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // 创建用户
        const [result] = await db.execute(
            'INSERT INTO users (username, email, password, name, phone) VALUES (?, ?, ?, ?, ?)',
            [username, email, hashedPassword, name, phone]
        );
        
        res.status(201).json({ message: '注册成功', userId: result.insertId });
    } catch (error) {
        console.error('注册错误:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 用户登录
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // 查找用户
        const [users] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
        
        if (users.length === 0) {
            return res.status(401).json({ message: '用户名或密码错误' });
        }
        
        const user = users[0];
        
        // 验证密码
        const isValidPassword = await bcrypt.compare(password, user.password);
        
        if (!isValidPassword) {
            return res.status(401).json({ message: '用户名或密码错误' });
        }
        
        // 生成JWT令牌
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
        );
        
        // 返回用户信息（不包含密码）
        const { password: _, ...userInfo } = user;
        
        res.json({
            message: '登录成功',
            token,
            user: userInfo
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取用户信息
app.get('/api/auth/profile', authenticateToken, (req, res) => {
    const { password: _, ...userInfo } = req.user;
    res.json({ user: userInfo });
});

// 用户登出
app.post('/api/auth/logout', authenticateToken, (req, res) => {
    res.json({ message: '登出成功' });
});

// 提交面试申请
app.post('/api/applications/submit', authenticateToken, async (req, res) => {
    try {
        const { position, experience, education, skills, project, motivation, salary } = req.body;
        const userId = req.user.id;
        
        // 检查用户是否已提交申请
        const [existing] = await db.execute('SELECT id FROM applications WHERE user_id = ?', [userId]);
        
        if (existing.length > 0) {
            return res.status(400).json({ message: '您已经提交过面试申请' });
        }
        
        // 创建申请
        const [result] = await db.execute(
            'INSERT INTO applications (user_id, position, experience, education, skills, project, motivation, salary) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [userId, position, experience, education, skills, project, motivation, salary]
        );
        
        res.status(201).json({ message: '申请提交成功', applicationId: result.insertId });
    } catch (error) {
        console.error('提交申请错误:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 获取申请列表
app.get('/api/applications', authenticateToken, async (req, res) => {
    try {
        const { status } = req.query;
        let query = `
            SELECT a.*, u.name, u.email, u.phone, u.username,
                   r.name as reviewed_by_name
            FROM applications a
            JOIN users u ON a.user_id = u.id
            LEFT JOIN users r ON a.reviewed_by = r.id
        `;
        let params = [];
        
        if (req.user.role === 'user') {
            // 普通用户只能看到自己的申请
            query += ' WHERE a.user_id = ?';
            params.push(req.user.id);
        } else if (status && status !== 'all') {
            // 管理员可以按状态筛选
            query += ' WHERE a.status = ?';
            params.push(status);
        }
        
        query += ' ORDER BY a.submitted_at DESC';
        
        const [applications] = await db.execute(query, params);
        
        res.json({ applications });
    } catch (error) {
        console.error('获取申请列表错误:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 更新申请状态（管理员）
app.put('/api/applications/status/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: '无效的状态' });
        }
        
        await db.execute(
            'UPDATE applications SET status = ?, reviewed_at = NOW(), reviewed_by = ? WHERE id = ?',
            [status, req.user.id, id]
        );
        
        res.json({ message: '状态更新成功' });
    } catch (error) {
        console.error('更新状态错误:', error);
        res.status(500).json({ message: '服务器错误' });
    }
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 启动服务器
async function startServer() {
    await initDatabase();
    
    app.listen(PORT, () => {
        console.log(`服务器运行在端口 ${PORT}`);
    });
}

startServer().catch(console.error);