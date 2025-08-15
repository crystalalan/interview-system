class InterviewSystem {
    constructor() {
        this.currentUser = null;
        this.applications = [];
        
        this.initializeEventListeners();
        this.checkLoginStatus();
    }
    
    initializeEventListeners() {
        // 导航按钮
        document.getElementById('loginBtn').addEventListener('click', () => this.showLogin());
        document.getElementById('registerBtn').addEventListener('click', () => this.showRegister());
        document.getElementById('logoutBtn').addEventListener('click', () => this.logout());
        
        // 表单提交
        document.getElementById('loginFormElement').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('registerFormElement').addEventListener('submit', (e) => this.handleRegister(e));
        document.getElementById('interviewFormElement').addEventListener('submit', (e) => this.handleInterviewSubmission(e));
        
        // 管理员功能
        document.getElementById('refreshBtn').addEventListener('click', () => this.loadApplications());
        document.getElementById('statusFilter').addEventListener('change', () => this.filterApplications());
    }
    
    checkLoginStatus() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.updateUI();
        }
    }
    
    showLogin() {
        this.hideAllForms();
        document.getElementById('loginForm').classList.remove('hidden');
    }
    
    showRegister() {
        this.hideAllForms();
        document.getElementById('registerForm').classList.remove('hidden');
    }
    
    hideAllForms() {
        document.getElementById('loginForm').classList.add('hidden');
        document.getElementById('registerForm').classList.add('hidden');
        document.getElementById('interviewForm').classList.add('hidden');
        document.getElementById('adminPanel').classList.add('hidden');
    }
    
    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        
        try {
            this.showLoadingMessage('正在登录...');
            const response = await apiClient.login({ username, password });
            
            this.currentUser = response.user;
            this.updateUI();
            this.showSuccessMessage('登录成功！');
            
            // 清空表单
            document.getElementById('loginFormElement').reset();
        } catch (error) {
            console.error('登录失败:', error);
            this.showErrorMessage(error.message || '登录失败，请检查用户名和密码');
        }
    }
    
    async handleRegister(e) {
        e.preventDefault();
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const name = document.getElementById('registerName').value;
        const phone = document.getElementById('registerPhone').value;
        
        try {
            this.showLoadingMessage('正在注册...');
            
            const userData = {
                username,
                email,
                password,
                name,
                phone
            };
            
            await apiClient.register(userData);
            this.showSuccessMessage('注册成功！请登录。');
            
            // 清空表单并切换到登录页面
            document.getElementById('registerFormElement').reset();
            this.showLogin();
        } catch (error) {
            console.error('注册失败:', error);
            this.showErrorMessage(error.message || '注册失败，请重试');
        }
    }
    
    async handleInterviewSubmission(e) {
        e.preventDefault();
        
        try {
            this.showLoadingMessage('正在提交申请...');
            
            const applicationData = {
                position: document.getElementById('position').value,
                experience: parseInt(document.getElementById('experience').value),
                education: document.getElementById('education').value,
                skills: document.getElementById('skills').value,
                project: document.getElementById('project').value,
                motivation: document.getElementById('motivation').value,
                salary: parseFloat(document.getElementById('salary').value)
            };
            
            await apiClient.submitApplication(applicationData);
            
            document.getElementById('submissionStatus').classList.remove('hidden');
            document.getElementById('statusText').textContent = '面试问卷已成功提交，请等待HR审核。';
            
            // 禁用表单
            document.getElementById('interviewFormElement').style.display = 'none';
            this.showSuccessMessage('申请提交成功！');
            
        } catch (error) {
            console.error('提交申请失败:', error);
            this.showErrorMessage(error.message || '提交失败，请重试');
        }
    }
    
    async updateUI() {
        if (this.currentUser) {
            document.getElementById('loginBtn').classList.add('hidden');
            document.getElementById('registerBtn').classList.add('hidden');
            document.getElementById('logoutBtn').classList.remove('hidden');
            document.getElementById('userInfo').classList.remove('hidden');
            document.getElementById('userInfo').textContent = `欢迎，${this.currentUser.name}`;
            
            this.hideAllForms();
            
            if (this.currentUser.role === 'admin') {
                document.getElementById('adminPanel').classList.remove('hidden');
                await this.loadApplications();
            } else {
                // 检查用户是否已提交申请
                await this.checkUserApplicationStatus();
            }
        } else {
            document.getElementById('loginBtn').classList.remove('hidden');
            document.getElementById('registerBtn').classList.remove('hidden');
            document.getElementById('logoutBtn').classList.add('hidden');
            document.getElementById('userInfo').classList.add('hidden');
            this.showLogin();
        }
    }
    
    async checkUserApplicationStatus() {
        try {
            const response = await apiClient.getApplications();
            const userApplication = response.applications?.find(app => app.userId === this.currentUser.id);
            
            document.getElementById('interviewForm').classList.remove('hidden');
            
            if (userApplication) {
                document.getElementById('interviewFormElement').style.display = 'none';
                document.getElementById('submissionStatus').classList.remove('hidden');
                
                let statusText = '';
                switch (userApplication.status) {
                    case 'pending':
                        statusText = '您的面试申请正在审核中，请耐心等待。';
                        break;
                    case 'approved':
                        statusText = '恭喜！您的面试申请已通过，HR将会联系您安排面试时间。';
                        break;
                    case 'rejected':
                        statusText = '很遗憾，您的面试申请未通过审核。感谢您的关注。';
                        break;
                }
                document.getElementById('statusText').textContent = statusText;
            } else {
                document.getElementById('interviewFormElement').style.display = 'block';
                document.getElementById('submissionStatus').classList.add('hidden');
            }
        } catch (error) {
            console.error('检查申请状态失败:', error);
            // 如果检查失败，显示申请表单
            document.getElementById('interviewForm').classList.remove('hidden');
        }
    }
    
    async logout() {
        try {
            await apiClient.logout();
        } catch (error) {
            console.error('登出失败:', error);
        } finally {
            this.currentUser = null;
            this.updateUI();
            this.showSuccessMessage('已成功登出');
        }
    }
    
    async loadApplications() {
        const applicantsList = document.getElementById('applicantsList');
        
        try {
            this.showLoadingMessage('正在加载申请数据...');
            
            const statusFilter = document.getElementById('statusFilter').value;
            const filterStatus = statusFilter === 'all' ? null : statusFilter;
            
            const response = await apiClient.getApplications(filterStatus);
            this.applications = response.applications || [];
            
            applicantsList.innerHTML = '';
            
            if (this.applications.length === 0) {
                applicantsList.innerHTML = '<p style="text-align: center; color: #718096;">暂无面试申请</p>';
                return;
            }
            
            this.applications.forEach(app => {
                const card = this.createApplicationCard(app);
                applicantsList.appendChild(card);
            });
            
        } catch (error) {
            console.error('加载申请失败:', error);
            applicantsList.innerHTML = '<p style="text-align: center; color: #e53e3e;">加载失败，请重试</p>';
            this.showErrorMessage('加载申请数据失败');
        }
    }
    
    createApplicationCard(application) {
        const card = document.createElement('div');
        card.className = 'applicant-card';
        
        const statusClass = `status-${application.status}`;
        const statusText = {
            'pending': '待审核',
            'approved': '已通过',
            'rejected': '未通过'
        }[application.status];
        
        const educationText = {
            'bachelor': '本科',
            'master': '硕士',
            'doctor': '博士',
            'other': '其他'
        }[application.education];
        
        const positionText = {
            'frontend': '前端工程师',
            'backend': '后端工程师',
            'fullstack': '全栈工程师',
            'ui': 'UI设计师',
            'product': '产品经理'
        }[application.position];
        
        card.innerHTML = `
            <div class="applicant-header">
                <div class="applicant-name">${application.name}</div>
                <div class="status-badge ${statusClass}">${statusText}</div>
            </div>
            <div class="applicant-details">
                <div class="detail-item">
                    <div class="detail-label">应聘职位</div>
                    <div class="detail-value">${positionText}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">工作经验</div>
                    <div class="detail-value">${application.experience} 年</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">学历</div>
                    <div class="detail-value">${educationText}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">期望薪资</div>
                    <div class="detail-value">${application.salary} 万元/年</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">联系方式</div>
                    <div class="detail-value">${application.email}<br>${application.phone}</div>
                </div>
                <div class="detail-item">
                    <div class="detail-label">提交时间</div>
                    <div class="detail-value">${new Date(application.submittedAt).toLocaleString()}</div>
                </div>
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <div class="detail-label">技能描述</div>
                <div class="detail-value">${application.skills}</div>
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <div class="detail-label">项目经验</div>
                <div class="detail-value">${application.project}</div>
            </div>
            <div class="detail-item" style="grid-column: 1 / -1;">
                <div class="detail-label">求职动机</div>
                <div class="detail-value">${application.motivation}</div>
            </div>
            <div class="applicant-actions">
                <button class="action-btn approve-btn" onclick="interviewSystem.updateApplicationStatus('${application.id}', 'approved')" 
                        ${application.status !== 'pending' ? 'disabled' : ''}>
                    通过
                </button>
                <button class="action-btn reject-btn" onclick="interviewSystem.updateApplicationStatus('${application.id}', 'rejected')"
                        ${application.status !== 'pending' ? 'disabled' : ''}>
                    不通过
                </button>
            </div>
        `;
        
        return card;
    }
    
    async updateApplicationStatus(applicationId, status) {
        try {
            this.showLoadingMessage('正在更新状态...');
            
            await apiClient.updateApplicationStatus(applicationId, status);
            
            // 重新加载申请列表
            await this.loadApplications();
            
            const statusText = status === 'approved' ? '通过' : '不通过';
            this.showSuccessMessage(`申请状态已更新为：${statusText}`);
            
        } catch (error) {
            console.error('更新状态失败:', error);
            this.showErrorMessage(error.message || '更新状态失败，请重试');
        }
    }
    
    async filterApplications() {
        // 重新加载申请数据，应用筛选
        await this.loadApplications();
    }
    
    showSuccessMessage(message) {
        alert(message);
    }
    
    showErrorMessage(message) {
        alert(message);
    }
    
    showLoadingMessage(message) {
        // 可以在这里添加加载指示器
        console.log(message);
    }
}

// 初始化系统
const interviewSystem = new InterviewSystem();