// 配置文件
const CONFIG = {
    // 自动检测环境
    API_BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
        ? 'http://localhost:3000/api'
        : `${window.location.protocol}//${window.location.host}/api`,
    
    // API 端点
    ENDPOINTS: {
        REGISTER: '/auth/register',
        LOGIN: '/auth/login',
        LOGOUT: '/auth/logout',
        PROFILE: '/auth/profile',
        SUBMIT_APPLICATION: '/applications/submit',
        GET_APPLICATIONS: '/applications',
        UPDATE_APPLICATION_STATUS: '/applications/status'
    }
};
