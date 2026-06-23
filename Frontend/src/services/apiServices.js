import axios from 'axios';
import store from '../redux/store';
import { authActions } from '../redux/slices';

// Central Axios configuration
const API = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10s timeout
});

// REQUEST INTERCEPTOR: Inject Bearer JWT Token automatically
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// RESPONSE INTERCEPTOR: Global response wrapper & automatic 401 handling
API.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const originalRequest = config => config;
    
    // Auto logout on token expiration
    if (error.response && error.response.status === 401) {
      console.warn('Session expired or unauthorized request. Triggering logout.');
      store.dispatch(authActions.logoutUser());
    }
    
    // Formulate descriptive error messages
    const message = error.response?.data?.message || 'Server connection timed out. Please check your network connectivity.';
    return Promise.reject(new Error(message));
  }
);

// ==========================================
// 1. AUTH SERVICE
// ==========================================
export const AuthService = {
  async register(data) {
    return API.post('/auth/register', data);
  },
  async login(data) {
    return API.post('/auth/login', data);
  },
  async getMe() {
    return API.get('/auth/me');
  },
  async updateProfile(data) {
    return API.put('/auth/profile', data);
  },
  async listUsers() {
    return API.get('/auth/users');
  },
  async blockUser(id, status) {
    return API.put(`/auth/users/${id}/block`, { status });
  }
};

// ==========================================
// 2. PRODUCT SERVICE
// ==========================================
export const ProductService = {
  async listMarketplace(params) {
    return API.get('/products', { params });
  },
  async getDetails(id) {
    return API.get(`/products/${id}`);
  },
  async addProduct(data) {
    return API.post('/products', data);
  },
  async updateProduct(id, data) {
    return API.put(`/products/${id}`, data);
  },
  async deleteProduct(id) {
    return API.delete(`/products/${id}`);
  },
  async getSellerProducts() {
    return API.get('/products/seller/me');
  },
  async getAdminProducts() {
    return API.get('/products/admin/all');
  },
  async toggleWishlist(productId) {
    return API.post('/wishlist/toggle', { productId });
  },
  async getWishlist() {
    return API.get('/wishlist');
  },
  
  // Category management
  async getCategories() {
    return API.get('/categories');
  },
  async addCategory(data) {
    return API.post('/categories', data);
  },
  async updateCategory(id, data) {
    return API.put(`/categories/${id}`, data);
  },
  async deleteCategory(id) {
    return API.delete(`/categories/${id}`);
  },
  async getSubcategories(categoryId) {
    return API.get(`/categories/${categoryId}/subcategories`);
  },
  async addSubcategory(data) {
    return API.post('/categories/subcategory', data);
  }
};

// ==========================================
// 3. BID SERVICE
// ==========================================
export const BidService = {
  async createBid(data) {
    return API.post('/bids', data);
  },
  async getBuyerBids() {
    return API.get('/bids/buyer/me');
  },
  async getSellerBids() {
    return API.get('/bids/seller/me');
  },
  async getDetails(id) {
    return API.get(`/bids/${id}`);
  },
  async createNegotiation(data) {
    return API.post('/bids/negotiate', data);
  },
  async acceptBid(id) {
    return API.post(`/bids/${id}/accept`);
  },
  async rejectBid(id) {
    return API.post(`/bids/${id}/reject`);
  }
};

// ==========================================
// 4. MESSAGING SERVICE
// ==========================================
export const MessageService = {
  async getChats() {
    return API.get('/messages');
  },
  async getMessages(peerId, productId = null) {
    return API.get(`/messages/${peerId}`, { params: { productId } });
  },
  async sendMessage(data) {
    return API.post('/messages', data);
  }
};

// ==========================================
// 5. SUBSCRIPTION SERVICE
// ==========================================
export const SubscriptionService = {
  async getMySubscription() {
    return API.get('/subscriptions/me');
  },
  async upgradeSubscription(planType) {
    return API.post('/subscriptions', { planType });
  },
  async getAdminSubscriptions() {
    return API.get('/subscriptions/admin/all');
  }
};

// ==========================================
// 6. SUPPORT HELPDESK SERVICE
// ==========================================
export const HelpdeskService = {
  async createTicket(data) {
    return API.post('/helpdesk', data);
  },
  async getMyTickets() {
    return API.get('/helpdesk/me');
  },
  async listAllTickets() {
    return API.get('/helpdesk/admin/all');
  },
  async updateTicketStatus(id, status) {
    return API.put(`/helpdesk/${id}/status`, { status });
  }
};

// ==========================================
// 7. SYSTEM AUDITING & AI CHATBOT SERVICE
// ==========================================
export const SystemService = {
  async getActivityLogs() {
    return API.get('/system/logs');
  },
  async getDashboardMetrics() {
    return API.get('/system/metrics');
  },
  async queryChatbot(query, location = '') {
    return API.post('/system/chatbot', { query, location });
  }
};
