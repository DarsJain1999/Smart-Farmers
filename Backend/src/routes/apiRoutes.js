const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middlewares/authMiddleware');
const {
  AuthController,
  ProductController,
  CategoryController,
  BidController,
  MessageController,
  SubscriptionController,
  HelpdeskController,
  SystemController
} = require('../controllers/apiControllers');

// ==========================================
// AUTHENTICATION MODULE
// ==========================================
router.post('/auth/register', AuthController.register);
router.post('/auth/login', AuthController.login);
router.get('/auth/me', authMiddleware, AuthController.getMe);
router.put('/auth/profile', authMiddleware, AuthController.updateProfile);
router.get('/auth/users', authMiddleware, roleMiddleware(['SUPER_ADMIN']), AuthController.listUsers);
router.put('/auth/users/:id/block', authMiddleware, roleMiddleware(['SUPER_ADMIN']), AuthController.blockUser);

// ==========================================
// PRODUCT MODULE
// ==========================================
router.get('/products', ProductController.listMarketplace);
router.get('/products/seller/me', authMiddleware, roleMiddleware(['SELLER']), ProductController.getSellerProducts);
router.get('/products/admin/all', authMiddleware, roleMiddleware(['SUPER_ADMIN']), ProductController.listAllAdmin);
router.get('/products/:id', ProductController.getDetails);
router.post('/products', authMiddleware, roleMiddleware(['SELLER', 'SUPER_ADMIN']), ProductController.addProduct);
router.put('/products/:id', authMiddleware, roleMiddleware(['SELLER', 'SUPER_ADMIN']), ProductController.updateProduct);
router.delete('/products/:id', authMiddleware, roleMiddleware(['SELLER', 'SUPER_ADMIN']), ProductController.deleteProduct);

// WISHLIST MODULE
router.post('/wishlist/toggle', authMiddleware, ProductController.toggleWishlist);
router.get('/wishlist', authMiddleware, ProductController.getWishlist);

// ==========================================
// CATEGORY MODULE
// ==========================================
router.get('/categories', CategoryController.list);
router.post('/categories', authMiddleware, CategoryController.addCategory);
router.put('/categories/:id', authMiddleware, roleMiddleware(['SUPER_ADMIN']), CategoryController.updateCategory);
router.delete('/categories/:id', authMiddleware, roleMiddleware(['SUPER_ADMIN']), CategoryController.deleteCategory);

// SUBCATEGORY
router.post('/categories/subcategory', authMiddleware, roleMiddleware(['SUPER_ADMIN']), CategoryController.addSubcategory);
router.get('/categories/:categoryId/subcategories', CategoryController.listSubcategories);

// ==========================================
// BID & NEGOTIATION MODULE
// ==========================================
router.post('/bids', authMiddleware, roleMiddleware(['BUYER', 'SUPER_ADMIN']), BidController.createBid);
router.get('/bids/buyer/me', authMiddleware, roleMiddleware(['BUYER']), BidController.getBuyerBids);
router.get('/bids/seller/me', authMiddleware, roleMiddleware(['SELLER']), BidController.getSellerBids);
router.get('/bids/:id', authMiddleware, BidController.getBidDetails);
router.post('/bids/negotiate', authMiddleware, BidController.createNegotiationOffer);
router.post('/bids/:id/accept', authMiddleware, roleMiddleware(['SELLER']), BidController.acceptBid);
router.post('/bids/:id/reject', authMiddleware, roleMiddleware(['SELLER']), BidController.rejectBid);

// ==========================================
// MESSAGING MODULE
// ==========================================
router.get('/messages', authMiddleware, MessageController.getChats);
router.get('/messages/:peerId', authMiddleware, MessageController.getMessages);
router.post('/messages', authMiddleware, MessageController.sendMessage);

// ==========================================
// SUBSCRIPTION MODULE
// ==========================================
router.get('/subscriptions/me', authMiddleware, SubscriptionController.getMySubscription);
router.post('/subscriptions', authMiddleware, SubscriptionController.updateSubscription);
router.get('/subscriptions/admin/all', authMiddleware, roleMiddleware(['SUPER_ADMIN']), SubscriptionController.listSubscriptionsAdmin);

// ==========================================
// HELPDESK SUPPORT MODULE
// ==========================================
router.post('/helpdesk', authMiddleware, HelpdeskController.createTicket);
router.get('/helpdesk/me', authMiddleware, HelpdeskController.getMyTickets);
router.get('/helpdesk/admin/all', authMiddleware, roleMiddleware(['SUPER_ADMIN']), HelpdeskController.listAllAdmin);
router.put('/helpdesk/:id/status', authMiddleware, roleMiddleware(['SUPER_ADMIN']), HelpdeskController.updateTicketStatus);

// ==========================================
// CHATBOT & SYSTEM AUDITS MODULE
// ==========================================
router.get('/system/logs', authMiddleware, roleMiddleware(['SUPER_ADMIN']), SystemController.getActivityLogs);
router.get('/system/metrics', authMiddleware, roleMiddleware(['SUPER_ADMIN']), SystemController.getSystemDashboardMetrics);
router.post('/system/chatbot', SystemController.queryChatbot);

module.exports = router;
