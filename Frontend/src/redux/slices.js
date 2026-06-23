import { createSlice } from '@reduxjs/toolkit';

// ==========================================
// 1. AUTH SLICE
// ==========================================
const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: localStorage.getItem('token') || null,
    user: JSON.parse(localStorage.getItem('user')) || null,
    isAuthenticated: !!localStorage.getItem('token'),
    loading: false,
    error: null,
    registrationStep: 1, // 1: Basic, 2: Business, 3: Verification
    regData: {}
  },
  reducers: {
    authStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    authSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.token = action.payload.token;
      state.user = action.payload.user;
      localStorage.setItem('token', action.payload.token);
      localStorage.setItem('user', JSON.stringify(action.payload.user));
    },
    authFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    logoutUser: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
    setRegistrationStep: (state, action) => {
      state.registrationStep = action.payload;
    },
    updateRegistrationData: (state, action) => {
      state.regData = { ...state.regData, ...action.payload };
    },
    clearRegistration: (state) => {
      state.registrationStep = 1;
      state.regData = {};
    }
  }
});

// ==========================================
// 2. PRODUCTS SLICE
// ==========================================
const productsSlice = createSlice({
  name: 'products',
  initialState: {
    items: [],
    sellerItems: [],
    adminItems: [],
    wishlist: [],
    currentProduct: null,
    categories: [],
    subcategories: [],
    loading: false,
    error: null,
    total: 0,
    page: 1,
    pages: 1,
    filters: {
      search: '',
      categoryId: '',
      state: '',
      city: '',
      sort: 'newest'
    }
  },
  reducers: {
    productsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchProductsSuccess: (state, action) => {
      state.loading = false;
      state.items = action.payload.products;
      state.total = action.payload.total;
      state.page = action.payload.page;
      state.pages = action.payload.pages;
    },
    fetchSellerProductsSuccess: (state, action) => {
      state.loading = false;
      state.sellerItems = action.payload;
    },
    fetchAdminProductsSuccess: (state, action) => {
      state.loading = false;
      state.adminItems = action.payload;
    },
    fetchProductDetailsSuccess: (state, action) => {
      state.loading = false;
      state.currentProduct = action.payload;
    },
    fetchWishlistSuccess: (state, action) => {
      state.loading = false;
      state.wishlist = action.payload;
    },
    fetchCategoriesSuccess: (state, action) => {
      state.categories = action.payload;
    },
    fetchSubcategoriesSuccess: (state, action) => {
      state.subcategories = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = { search: '', categoryId: '', state: '', city: '', sort: 'newest' };
    },
    productsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    }
  }
});

// ==========================================
// 3. BIDS SLICE
// ==========================================
const bidsSlice = createSlice({
  name: 'bids',
  initialState: {
    buyerBids: [],
    sellerBids: [],
    currentBid: null,
    negotiationTimeline: [],
    loading: false,
    error: null
  },
  reducers: {
    bidsStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchBuyerBidsSuccess: (state, action) => {
      state.loading = false;
      state.buyerBids = action.payload;
    },
    fetchSellerBidsSuccess: (state, action) => {
      state.loading = false;
      state.sellerBids = action.payload;
    },
    fetchBidDetailsSuccess: (state, action) => {
      state.loading = false;
      state.currentBid = action.payload.bid;
      state.negotiationTimeline = action.payload.timeline;
    },
    addNegotiationSuccess: (state, action) => {
      state.loading = false;
      state.negotiationTimeline.push(action.payload);
      if (state.currentBid) {
        state.currentBid.status = 'COUNTERED';
        state.currentBid.bid_amount = action.payload.counter_amount;
        state.currentBid.quantity = action.payload.counter_quantity;
      }
    },
    bidsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    }
  }
});

// ==========================================
// 4. MESSAGES SLICE
// ==========================================
const messagesSlice = createSlice({
  name: 'messages',
  initialState: {
    chats: [],
    activeConversation: [],
    typingStatus: {}, // peerId -> typing (boolean)
    loading: false,
    error: null
  },
  reducers: {
    messagesStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    fetchChatsSuccess: (state, action) => {
      state.loading = false;
      state.chats = action.payload;
    },
    fetchConversationSuccess: (state, action) => {
      state.loading = false;
      state.activeConversation = action.payload;
    },
    addMessageToConversation: (state, action) => {
      state.activeConversation.push(action.payload);
      // Update chats last message
      const chatIdx = state.chats.findIndex(c => c.peer_id === action.payload.receiver_id || c.peer_id === action.payload.sender_id);
      if (chatIdx !== -1) {
        state.chats[chatIdx].last_message = action.payload.content;
        state.chats[chatIdx].last_timestamp = action.payload.created_at;
      }
    },
    setPeerTyping: (state, action) => {
      const { peerId, typing } = action.payload;
      state.typingStatus[peerId] = typing;
    },
    messagesFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    }
  }
});

// ==========================================
// 5. NOTIFICATIONS SLICE
// ==========================================
const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: {
    items: [],
    loading: false
  },
  reducers: {
    fetchNotificationsSuccess: (state, action) => {
      state.items = action.payload;
    },
    addNotification: (state, action) => {
      state.items.unshift(action.payload);
    },
    markAllNotificationsRead: (state) => {
      state.items.forEach(n => { n.is_read = true; });
    }
  }
});

// Export slices
export const authActions = authSlice.actions;
export const productsActions = productsSlice.actions;
export const bidsActions = bidsSlice.actions;
export const messagesActions = messagesSlice.actions;
export const notificationsActions = notificationsSlice.actions;

export const authReducer = authSlice.reducer;
export const productsReducer = productsSlice.reducer;
export const bidsReducer = bidsSlice.reducer;
export const messagesReducer = messagesSlice.reducer;
export const notificationsReducer = notificationsSlice.reducer;
