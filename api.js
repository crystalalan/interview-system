// API 通信模块
class APIClient {
    constructor() {
        this.baseURL = CONFIG.API_BASE_URL;
        this.token = localStorage.getItem('authToken');
    }

    // 设置认证令牌
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('authToken', token);
        } else {
            localStorage.removeItem('authToken');
        }
    }

    // 获取请求头
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // 通用请求方法
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(),
            ...options
        };

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || '请求失败');
            }

            return data;
        } catch (error) {
            console.error('API请求错误:', error);
            throw error;
        }
    }

    // GET 请求
    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    // POST 请求
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // PUT 请求
    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    // DELETE 请求
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    // 用户注册
    async register(userData) {
        return this.post(CONFIG.ENDPOINTS.REGISTER, userData);
    }

    // 用户登录
    async login(credentials) {
        const response = await this.post(CONFIG.ENDPOINTS.LOGIN, credentials);
        if (response.token) {
            this.setToken(response.token);
        }
        return response;
    }

    // 用户登出
    async logout() {
        try {
            await this.post(CONFIG.ENDPOINTS.LOGOUT);
        } finally {
            this.setToken(null);
        }
    }

    // 获取用户信息
    async getProfile() {
        return this.get(CONFIG.ENDPOINTS.PROFILE);
    }

    // 提交面试申请
    async submitApplication(applicationData) {
        return this.post(CONFIG.ENDPOINTS.SUBMIT_APPLICATION, applicationData);
    }

    // 获取所有申请（管理员）
    async getApplications(status = null) {
        let endpoint = CONFIG.ENDPOINTS.GET_APPLICATIONS;
        if (status) {
            endpoint += `?status=${status}`;
        }
        return this.get(endpoint);
    }

    // 更新申请状态（管理员）
    async updateApplicationStatus(applicationId, status) {
        return this.put(`${CONFIG.ENDPOINTS.UPDATE_APPLICATION_STATUS}/${applicationId}`, { status });
    }
}

// 创建全局 API 客户端实例
const apiClient = new APIClient();