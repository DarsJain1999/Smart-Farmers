const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const {
  UserRepository,
  CategoryRepository,
  ProductRepository,
  BidRepository,
  MessageRepository,
  SubscriptionRepository,
  NotificationRepository,
  WishlistRepository,
  ActivityLogRepository,
  HelpdeskRepository
} = require('../repositories/dbRepository');

// Helper to generate access and refresh tokens
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'super_secret_farmers_marketplace_token_key_2026',
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET || 'super_secret_refresh_token_farmers_key_2026',
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );
  return { accessToken, refreshToken };
};

// ==========================================
// 1. AUTH CONTROLLER
// ==========================================
const AuthController = {
  async register(req, res, next) {
    try {
      const { email, password, fullName, role, phone, companyName, address, city, state, zipCode } = req.body;
      
      const existing = await UserRepository.findByEmail(email);
      if (existing) {
        return res.status(400).json({ message: 'A user account is already registered with this email address.' });
      }

      const user = await UserRepository.create({
        email, password, fullName, role, phone, companyName, address, city, state, zipCode
      });

      const { accessToken, refreshToken } = generateTokens(user);
      
      await ActivityLogRepository.log(user.id, 'REGISTRATION', `User successfully registered as a ${role}`);
      await NotificationRepository.create({
        userId: user.id,
        type: 'SYSTEM',
        title: 'Welcome to Smart Farmers Marketplace!',
        content: `Hi ${fullName}, welcome! You have registered as a ${role}. Explore our marketplace, setup subscriptions, or update products.`
      });

      res.status(201).json({
        success: true,
        message: 'Registration completed successfully.',
        user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role, status: user.status },
        accessToken,
        refreshToken
      });
    } catch (e) {
      next(e);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password, rememberMe } = req.body;

      const user = await UserRepository.findByEmail(email);
      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials. User email not found.' });
      }

      if (user.status === 'BLOCKED') {
        return res.status(403).json({ message: 'Your account has been suspended by platform administrators.' });
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials. Password check failed.' });
      }

      const { accessToken, refreshToken } = generateTokens(user);
      
      // Update session metrics
      await ActivityLogRepository.log(user.id, 'LOGIN', `Logged in successfully from IP: ${req.ip || '127.0.0.1'}`);

      // Handle custom remember me expiration if needed
      const maxAge = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role, status: user.status },
        accessToken,
        refreshToken,
        expiresIn: maxAge
      });
    } catch (e) {
      next(e);
    }
  },

  async getMe(req, res, next) {
    try {
      const sub = await SubscriptionRepository.getActiveByUserId(req.user.id);
      res.status(200).json({
        success: true,
        user: {
          id: req.user.id,
          email: req.user.email,
          fullName: req.user.full_name,
          role: req.user.role,
          phone: req.user.phone,
          companyName: req.user.company_name,
          address: req.user.address,
          city: req.user.city,
          state: req.user.state,
          zipCode: req.user.zip_code,
          status: req.user.status,
          emailVerified: req.user.email_verified
        },
        subscription: sub
      });
    } catch (e) {
      next(e);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const updated = await UserRepository.update(req.user.id, req.body);
      await ActivityLogRepository.log(req.user.id, 'PROFILE_UPDATE', 'Updated user profile information');
      res.status(200).json({ success: true, message: 'Profile updated successfully.', user: updated });
    } catch (e) {
      next(e);
    }
  },

  async blockUser(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body; // BLOCKED, ACTIVE
      const user = await UserRepository.update(id, { status });
      await ActivityLogRepository.log(req.user.id, 'ADMIN_ACTION', `Changed user status of ID ${id} to ${status}`);
      res.status(200).json({ success: true, message: `User status changed to ${status}`, user });
    } catch (e) {
      next(e);
    }
  },

  async listUsers(req, res, next) {
    try {
      const list = await UserRepository.listAll();
      res.status(200).json({ success: true, users: list });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 2. PRODUCT CONTROLLER
// ==========================================
const ProductController = {
  async listMarketplace(req, res, next) {
    try {
      const data = await ProductRepository.queryMarketplace(req.query);
      res.status(200).json({ success: true, ...data });
    } catch (e) {
      next(e);
    }
  },

  async getDetails(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductRepository.findById(id);
      if (!product) {
        return res.status(404).json({ message: 'Product profile not found.' });
      }
      res.status(200).json({ success: true, product });
    } catch (e) {
      next(e);
    }
  },

  async addProduct(req, res, next) {
    try {
      const data = { ...req.body, sellerId: req.user.id };
      const product = await ProductRepository.create(data);
      
      await ActivityLogRepository.log(req.user.id, 'PRODUCT_CREATE', `Added product: ${product.name} (Grade: ${product.quality_grade})`);
      res.status(201).json({ success: true, message: 'Product created successfully.', product });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },

  async updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductRepository.findById(id);
      
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      if (product.seller_id !== req.user.id && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ message: 'Access denied. You can only modify your own products.' });
      }

      const updated = await ProductRepository.update(id, req.body);
      await ActivityLogRepository.log(req.user.id, 'PRODUCT_UPDATE', `Modified product details of ID: ${id}`);
      res.status(200).json({ success: true, message: 'Product successfully updated.', product: updated });
    } catch (e) {
      next(e);
    }
  },

  async deleteProduct(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductRepository.findById(id);
      
      if (!product) {
        return res.status(404).json({ message: 'Product not found.' });
      }

      if (product.seller_id !== req.user.id && req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ message: 'Access denied.' });
      }

      await ProductRepository.delete(id);
      await ActivityLogRepository.log(req.user.id, 'PRODUCT_DELETE', `Deleted product ID: ${id}`);
      res.status(200).json({ success: true, message: 'Product has been successfully deleted.' });
    } catch (e) {
      next(e);
    }
  },

  async getSellerProducts(req, res, next) {
    try {
      const products = await ProductRepository.getSellerProducts(req.user.id);
      res.status(200).json({ success: true, products });
    } catch (e) {
      next(e);
    }
  },

  async listAllAdmin(req, res, next) {
    try {
      const products = await ProductRepository.getAllAdmin();
      res.status(200).json({ success: true, products });
    } catch (e) {
      next(e);
    }
  },

  // Wishlist actions
  async toggleWishlist(req, res, next) {
    try {
      const { productId } = req.body;
      const list = await WishlistRepository.listByUser(req.user.id);
      const isSaved = list.some(p => p.id === productId);

      if (isSaved) {
        await WishlistRepository.remove(req.user.id, productId);
        res.status(200).json({ success: true, message: 'Removed from wishlist.', added: false });
      } else {
        await WishlistRepository.add(req.user.id, productId);
        res.status(200).json({ success: true, message: 'Added to wishlist.', added: true });
      }
    } catch (e) {
      next(e);
    }
  },

  async getWishlist(req, res, next) {
    try {
      const products = await WishlistRepository.listByUser(req.user.id);
      res.status(200).json({ success: true, products });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 3. CATEGORY CONTROLLER
// ==========================================
const CategoryController = {
  async list(req, res, next) {
    try {
      const includeInactive = req.user && req.user.role === 'SUPER_ADMIN';
      const categories = await CategoryRepository.list(includeInactive);
      res.status(200).json({ success: true, categories });
    } catch (e) {
      next(e);
    }
  },

  async addCategory(req, res, next) {
    try {
      const isCustom = req.user.role !== 'SUPER_ADMIN';
      const cat = await CategoryRepository.create({
        ...req.body,
        isCustom,
        createdBy: req.user.id
      });
      
      const msg = isCustom 
        ? 'Custom category request submitted successfully. Waiting for admin approval.' 
        : 'Category added successfully.';

      res.status(201).json({ success: true, message: msg, category: cat });
    } catch (e) {
      next(e);
    }
  },

  async updateCategory(req, res, next) {
    try {
      const { id } = req.params;
      const cat = await CategoryRepository.update(id, req.body);
      res.status(200).json({ success: true, message: 'Category updated successfully.', category: cat });
    } catch (e) {
      next(e);
    }
  },

  async deleteCategory(req, res, next) {
    try {
      const { id } = req.params;
      await CategoryRepository.deleteCascadeSafe(id);
      res.status(200).json({ 
        success: true, 
        message: 'Category deactivated successfully. Related products set to inactive to preserve integrity.' 
      });
    } catch (e) {
      next(e);
    }
  },

  async addSubcategory(req, res, next) {
    try {
      const { categoryId, name } = req.body;
      const sub = await CategoryRepository.addSubcategory(categoryId, name);
      res.status(201).json({ success: true, message: 'Subcategory added.', subcategory: sub });
    } catch (e) {
      next(e);
    }
  },

  async listSubcategories(req, res, next) {
    try {
      const { categoryId } = req.params;
      const list = await CategoryRepository.listSubcategories(categoryId);
      res.status(200).json({ success: true, subcategories: list });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 4. BID & NEGOTIATION CONTROLLER
// ==========================================
const BidController = {
  async createBid(req, res, next) {
    try {
      const { productId, bidAmount, quantity } = req.body;
      
      const product = await ProductRepository.findById(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product post not found.' });
      }

      if (product.seller_id === req.user.id) {
        return res.status(400).json({ message: 'You cannot place bids on your own agricultural products.' });
      }

      const bid = await BidRepository.create({
        productId, buyerId: req.user.id, bidAmount, quantity
      });

      await NotificationRepository.create({
        userId: product.seller_id,
        type: 'BID_UPDATE',
        title: 'New Bid Offer Received!',
        content: `A buyer placed a bid of $${bidAmount} for ${quantity} ${product.unit} of your product: ${product.name}.`
      });

      await ActivityLogRepository.log(req.user.id, 'BID_PLACE', `Placed a bid of $${bidAmount} on ${product.name}`);
      res.status(201).json({ success: true, message: 'Bid offer placed successfully.', bid });
    } catch (e) {
      res.status(400).json({ message: e.message });
    }
  },

  async getBidDetails(req, res, next) {
    try {
      const { id } = req.params;
      const bid = await BidRepository.findById(id);
      if (!bid) {
        return res.status(404).json({ message: 'Bid record not found.' });
      }
      const timeline = await BidRepository.getNegotiationTimeline(id);
      res.status(200).json({ success: true, bid, timeline });
    } catch (e) {
      next(e);
    }
  },

  async getBuyerBids(req, res, next) {
    try {
      const bids = await BidRepository.getBuyerBids(req.user.id);
      res.status(200).json({ success: true, bids });
    } catch (e) {
      next(e);
    }
  },

  async getSellerBids(req, res, next) {
    try {
      const bids = await BidRepository.getSellerBids(req.user.id);
      res.status(200).json({ success: true, bids });
    } catch (e) {
      next(e);
    }
  },

  async createNegotiationOffer(req, res, next) {
    try {
      const { bidId, counterAmount, counterQuantity, remarks } = req.body;
      const bid = await BidRepository.findById(bidId);
      
      if (!bid) {
        return res.status(404).json({ message: 'Bid not found.' });
      }

      const neg = await BidRepository.addNegotiation({
        bidId, senderId: req.user.id, counterAmount, counterQuantity, remarks
      });

      const recipientId = (req.user.id === bid.buyer_id) ? bid.seller_id : bid.buyer_id;
      
      await NotificationRepository.create({
        userId: recipientId,
        type: 'BID_UPDATE',
        title: 'New Counter Offer Made',
        content: `Counter offer of $${counterAmount} for ${counterQuantity} received for product ${bid.product_name}.`
      });

      await ActivityLogRepository.log(req.user.id, 'BID_COUNTER', `Counter offered $${counterAmount} on Bid ID: ${bidId}`);
      res.status(200).json({ success: true, message: 'Counter offer dispatched.', negotiation: neg });
    } catch (e) {
      next(e);
    }
  },

  async acceptBid(req, res, next) {
    try {
      const { id } = req.params;
      const bid = await BidRepository.findById(id);
      if (!bid) return res.status(404).json({ message: 'Bid not found.' });

      await BidRepository.updateStatus(id, 'ACCEPTED');
      
      // Notify parties
      await NotificationRepository.create({
        userId: bid.buyer_id,
        type: 'BID_UPDATE',
        title: 'Bid Accepted!',
        content: `Congratulations! Your offer for ${bid.product_name} has been ACCEPTED by the seller.`
      });

      await ActivityLogRepository.log(req.user.id, 'BID_ACCEPT', `Accepted Bid ID: ${id}`);
      res.status(200).json({ success: true, message: 'Bid offer accepted successfully.' });
    } catch (e) {
      next(e);
    }
  },

  async rejectBid(req, res, next) {
    try {
      const { id } = req.params;
      const bid = await BidRepository.findById(id);
      if (!bid) return res.status(404).json({ message: 'Bid not found.' });

      await BidRepository.updateStatus(id, 'REJECTED');
      
      await NotificationRepository.create({
        userId: bid.buyer_id,
        type: 'BID_UPDATE',
        title: 'Bid Rejected',
        content: `Your offer for ${bid.product_name} was rejected.`
      });

      await ActivityLogRepository.log(req.user.id, 'BID_REJECT', `Rejected Bid ID: ${id}`);
      res.status(200).json({ success: true, message: 'Bid offer rejected.' });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 5. MESSAGE CONTROLLER
// ==========================================
const MessageController = {
  async getChats(req, res, next) {
    try {
      const list = await MessageRepository.getChatsForUser(req.user.id);
      res.status(200).json({ success: true, chats: list });
    } catch (e) {
      next(e);
    }
  },

  async getMessages(req, res, next) {
    try {
      const { peerId } = req.params;
      const { productId } = req.query;
      const messages = await MessageRepository.getConversation(req.user.id, peerId, productId);
      res.status(200).json({ success: true, messages });
    } catch (e) {
      next(e);
    }
  },

  async sendMessage(req, res, next) {
    try {
      const { receiverId, productId, bidId, content, attachmentUrl } = req.body;
      const msg = await MessageRepository.create({
        senderId: req.user.id, receiverId, productId, bidId, content, attachmentUrl
      });
      res.status(201).json({ success: true, message: msg });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 6. SUBSCRIPTION CONTROLLER
// ==========================================
const SubscriptionController = {
  async getMySubscription(req, res, next) {
    try {
      const sub = await SubscriptionRepository.getActiveByUserId(req.user.id);
      res.status(200).json({ success: true, subscription: sub });
    } catch (e) {
      next(e);
    }
  },

  async updateSubscription(req, res, next) {
    try {
      const { planType } = req.body;
      const sub = await SubscriptionRepository.create({ userId: req.user.id, planType });
      
      await ActivityLogRepository.log(req.user.id, 'SUBSCRIPTION_UPGRADE', `Upgraded to subscription plan: ${planType}`);
      await NotificationRepository.create({
        userId: req.user.id,
        type: 'SUBSCRIPTION',
        title: 'Subscription Package Updated',
        content: `Your subscription has been updated to the ${planType} plan. Thank you for partnering with us!`
      });

      res.status(200).json({ success: true, message: `Successfully upgraded to ${planType}.`, subscription: sub });
    } catch (e) {
      next(e);
    }
  },

  async listSubscriptionsAdmin(req, res, next) {
    try {
      const list = await SubscriptionRepository.listAll();
      res.status(200).json({ success: true, subscriptions: list });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 7. HELPDESK & SUPPORT CONTROLLER
// ==========================================
const HelpdeskController = {
  async createTicket(req, res, next) {
    try {
      const { subject, description, priority } = req.body;
      const ticket = await HelpdeskRepository.create({
        userId: req.user.id, subject, description, priority
      });
      res.status(201).json({ success: true, ticket });
    } catch (e) {
      next(e);
    }
  },

  async getMyTickets(req, res, next) {
    try {
      const tickets = await HelpdeskRepository.getForUser(req.user.id);
      res.status(200).json({ success: true, tickets });
    } catch (e) {
      next(e);
    }
  },

  async listAllAdmin(req, res, next) {
    try {
      const tickets = await HelpdeskRepository.listAll();
      res.status(200).json({ success: true, tickets });
    } catch (e) {
      next(e);
    }
  },

  async updateTicketStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const t = await HelpdeskRepository.updateStatus(id, status);
      res.status(200).json({ success: true, ticket: t });
    } catch (e) {
      next(e);
    }
  }
};

// ==========================================
// 8. SYSTEM AUDIT & CHATBOT CONTROLLER
// ==========================================
const SystemController = {
  async getActivityLogs(req, res, next) {
    try {
      const logs = await ActivityLogRepository.listAll(100);
      res.status(200).json({ success: true, logs });
    } catch (e) {
      next(e);
    }
  },

  async getSystemDashboardMetrics(req, res, next) {
    try {
      if (req.user.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ message: 'Denied.' });
      }
      
      const userCount = db.getIsMockDB() ? db.mockState.users.length : (await db.query('SELECT count(*) FROM users')).rows[0].count;
      const productCount = db.getIsMockDB() ? db.mockState.products.length : (await db.query("SELECT count(*) FROM products WHERE status != 'DELETED'")).rows[0].count;
      const subscriptionCount = db.getIsMockDB() ? db.mockState.subscriptions.length : (await db.query("SELECT count(*) FROM subscriptions WHERE status = 'ACTIVE'")).rows[0].count;
      
      res.status(200).json({
        success: true,
        metrics: {
          users: parseInt(userCount),
          products: parseInt(productCount),
          activeSubscriptions: parseInt(subscriptionCount)
        }
      });
    } catch (e) {
      next(e);
    }
  },

  // Dynamic Chatbot handler supporting FAQs, recommendations by location
  async queryChatbot(req, res, next) {
    try {
      const { query, location } = req.body;
      const normalized = query.toLowerCase();
      
      let answer = "";
      
      if (normalized.includes('price') || normalized.includes('market')) {
        answer = "Based on our latest Market Index: \n- Wheat (Grade A): $340/Ton\n- Rice (Basmati): $850/Ton\n- Potatoes (Organic): $1.20/kg\nPrices are updated daily based on farm supplies.";
      } else if (normalized.includes('weather') || normalized.includes('rain')) {
        answer = "Current Regional Farm Weather forecast:\n- Grains Belt (North): 24°C, Sunny. Ideal harvest moisture index (12%).\n- Vegetables Corridor (South): 18°C, Light rain showers tomorrow. Keep fields clear.";
      } else if (normalized.includes('storage') || normalized.includes('warehouse')) {
        answer = "Nearby Storage & Warehouse facilities available:\n1. Agro-Cold Logistics Hub (City Center) - 85% occupancy, rates start at $0.45/sqft/month.\n2. Grain Elevators Co-Op - Silo storage options for Wheat/Corn. Free spaces: 120 Tons.";
      } else if (normalized.includes('how to bid') || normalized.includes('negotiate')) {
        answer = "To negotiate on products:\n1. Find products in Product Marketplace.\n2. Click 'Place BidOffer'.\n3. Enter amount and details. Offers expire in 7 days by default.";
      } else {
        answer = "Thank you for asking! I can help you with: \n1. Market Prices ('What is the wheat price?')\n2. Weather reports ('Weather update')\n3. Warehouse/Cold Storages recommendations ('Find storage near me')\n4. General FAQ support.";
      }
      
      res.status(200).json({ success: true, reply: answer });
    } catch (e) {
      next(e);
    }
  }
};

module.exports = {
  AuthController,
  ProductController,
  CategoryController,
  BidController,
  MessageController,
  SubscriptionController,
  HelpdeskController,
  SystemController
};
