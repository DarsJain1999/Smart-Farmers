const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Simple unique ID generator for Mock fallback DB
const genId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

// ==========================================
// 1. USER REPOSITORY
// ==========================================
const UserRepository = {
  async findByEmail(email) {
    if (db.getIsMockDB()) {
      return db.mockState.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
    }
    const res = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    return res.rows[0] || null;
  },

  async findById(id) {
    if (db.getIsMockDB()) {
      return db.mockState.users.find(u => u.id === id) || null;
    }
    const res = await db.query('SELECT * FROM users WHERE id = $1', [id]);
    return res.rows[0] || null;
  },

  async create({ email, password, fullName, role, phone, companyName, address, city, state, zipCode }) {
    const passwordHash = await bcrypt.hash(password, 10);
    
    if (db.getIsMockDB()) {
      const newUser = {
        id: 'usr-' + genId(),
        email,
        password_hash: passwordHash,
        full_name: fullName,
        role: role || 'BUYER',
        phone,
        company_name: companyName,
        address,
        city,
        state,
        zip_code: zipCode,
        status: 'ACTIVE',
        email_verified: false,
        created_at: new Date(),
        updated_at: new Date()
      };
      db.mockState.users.push(newUser);
      
      // Auto-assign Free subscription
      await SubscriptionRepository.create({ userId: newUser.id, planType: 'FREE' });
      return newUser;
    }

    const q = `
      INSERT INTO users (email, password_hash, full_name, role, phone, company_name, address, city, state, zip_code, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'ACTIVE')
      RETURNING *
    `;
    const params = [email, passwordHash, fullName, role, phone, companyName, address, city, state, zipCode];
    const res = await db.query(q, params);
    const user = res.rows[0];

    // Assign dynamic free plan
    await SubscriptionRepository.create({ userId: user.id, planType: 'FREE' });
    return user;
  },

  async update(id, updates) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.users.findIndex(u => u.id === id);
      if (idx === -1) return null;
      db.mockState.users[idx] = { ...db.mockState.users[idx], ...updates, updated_at: new Date() };
      return db.mockState.users[idx];
    }
    
    const fields = [];
    const params = [id];
    let counter = 2;
    
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = $${counter}`);
      params.push(val);
      counter++;
    }
    
    const q = `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $1 RETURNING *`;
    const res = await db.query(q, params);
    return res.rows[0] || null;
  },

  async listAll() {
    if (db.getIsMockDB()) {
      return db.mockState.users;
    }
    const res = await db.query('SELECT * FROM users ORDER BY created_at DESC');
    return res.rows;
  }
};

// ==========================================
// 2. CATEGORY REPOSITORY
// ==========================================
const CategoryRepository = {
  async list(includeInactive = false) {
    if (db.getIsMockDB()) {
      return includeInactive 
        ? db.mockState.categories 
        : db.mockState.categories.filter(c => c.status === 'ACTIVE');
    }
    const q = includeInactive 
      ? 'SELECT * FROM categories ORDER BY name ASC'
      : "SELECT * FROM categories WHERE status = 'ACTIVE' ORDER BY name ASC";
    const res = await db.query(q);
    return res.rows;
  },

  async findById(id) {
    if (db.getIsMockDB()) {
      return db.mockState.categories.find(c => c.id === id) || null;
    }
    const res = await db.query('SELECT * FROM categories WHERE id = $1', [id]);
    return res.rows[0] || null;
  },

  async create({ name, description, isCustom = false, createdBy = null, status = 'ACTIVE' }) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    if (db.getIsMockDB()) {
      const cat = {
        id: 'cat-' + genId(),
        name,
        slug,
        description,
        status: isCustom ? 'PENDING' : status,
        is_custom: isCustom,
        created_by: createdBy,
        created_at: new Date()
      };
      db.mockState.categories.push(cat);
      return cat;
    }
    const q = `
      INSERT INTO categories (name, slug, description, status, is_custom, created_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const params = [name, slug, description, isCustom ? 'PENDING' : status, isCustom, createdBy];
    const res = await db.query(q, params);
    return res.rows[0];
  },

  async update(id, { name, description, status }) {
    let slug;
    if (name) {
      slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    }
    if (db.getIsMockDB()) {
      const idx = db.mockState.categories.findIndex(c => c.id === id);
      if (idx === -1) return null;
      const updated = { ...db.mockState.categories[idx] };
      if (name) { updated.name = name; updated.slug = slug; }
      if (description !== undefined) updated.description = description;
      if (status !== undefined) updated.status = status;
      db.mockState.categories[idx] = updated;
      return updated;
    }

    const fields = [];
    const params = [id];
    let counter = 2;

    if (name) { fields.push(`name = $${counter}`, `slug = $${counter+1}`); params.push(name, slug); counter += 2; }
    if (description !== undefined) { fields.push(`description = $${counter}`); params.push(description); counter++; }
    if (status !== undefined) { fields.push(`status = $${counter}`); params.push(status); counter++; }

    const q = `UPDATE categories SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await db.query(q, params);
    return res.rows[0] || null;
  },

  async deleteCascadeSafe(id) {
    // BUSINESS RULE SAFEGUARD:
    // "If category deleted: DO NOT delete products. Set related products: Status = Inactive."
    if (db.getIsMockDB()) {
      const catIdx = db.mockState.categories.findIndex(c => c.id === id);
      if (catIdx === -1) return false;
      
      // Update Category to Inactive instead of hard deleting
      db.mockState.categories[catIdx].status = 'INACTIVE';
      
      // Update related products to Inactive
      db.mockState.products.forEach(p => {
        if (p.category_id === id) {
          p.status = 'INACTIVE';
        }
      });
      return true;
    }

    // Database transaction to ensure consistency
    await db.query('BEGIN');
    try {
      // Deactivate the category
      await db.query("UPDATE categories SET status = 'INACTIVE' WHERE id = $1", [id]);
      // Deactivate related products
      await db.query("UPDATE products SET status = 'INACTIVE' WHERE category_id = $1", [id]);
      await db.query('COMMIT');
      return true;
    } catch (e) {
      await db.query('ROLLBACK');
      throw e;
    }
  },

  // Subcategory management
  async addSubcategory(categoryId, name) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    if (db.getIsMockDB()) {
      const sub = {
        id: 'sub-' + genId(),
        category_id: categoryId,
        name,
        slug,
        created_at: new Date()
      };
      db.mockState.subcategories.push(sub);
      return sub;
    }
    const q = `INSERT INTO subcategories (category_id, name, slug) VALUES ($1, $2, $3) RETURNING *`;
    const res = await db.query(q, [categoryId, name, slug]);
    return res.rows[0];
  },

  async listSubcategories(categoryId) {
    if (db.getIsMockDB()) {
      return db.mockState.subcategories.filter(s => s.category_id === categoryId);
    }
    const res = await db.query('SELECT * FROM subcategories WHERE category_id = $1 ORDER BY name ASC', [categoryId]);
    return res.rows;
  }
};

// ==========================================
// 3. PRODUCT REPOSITORY
// ==========================================
const ProductRepository = {
  async findById(id) {
    if (db.getIsMockDB()) {
      const prod = db.mockState.products.find(p => p.id === id);
      if (!prod) return null;
      // Attach category and seller info for details view
      const seller = db.mockState.users.find(u => u.id === prod.seller_id);
      const category = db.mockState.categories.find(c => c.id === prod.category_id);
      return {
        ...prod,
        seller_name: seller ? seller.full_name : 'Unknown Farmer',
        seller_company: seller ? seller.company_name : '',
        seller_phone: seller ? seller.phone : '',
        category_name: category ? category.name : ''
      };
    }
    const q = `
      SELECT p.*, u.full_name as seller_name, u.company_name as seller_company, u.phone as seller_phone, c.name as category_name
      FROM products p
      LEFT JOIN users u ON p.seller_id = u.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = $1
    `;
    const res = await db.query(q, [id]);
    return res.rows[0] || null;
  },

  async create(data) {
    const { name, sellerId, categoryId, subcategoryId, quantity, unit, price, description, state, city, availabilityDate, qualityGrade, status, images, documents } = data;
    
    // BUSINESS RULE CHECK:
    // "Premium plan allows more products than Free"
    const sub = await SubscriptionRepository.getActiveByUserId(sellerId);
    const productCount = await this.countBySellerId(sellerId);
    
    let limit = 3; // Free limit
    if (sub && sub.plan_type === 'PREMIUM') limit = 20;
    if (sub && sub.plan_type === 'ENTERPRISE') limit = 9999;
    
    if (productCount >= limit && status !== 'DRAFT') {
      throw new Error(`Your subscription plan (${sub ? sub.plan_type : 'FREE'}) limits you to maximum ${limit} active products. Please upgrade your package.`);
    }

    const safeImages = Array.isArray(images) ? JSON.stringify(images) : '[]';
    const safeDocs = Array.isArray(documents) ? JSON.stringify(documents) : '[]';

    if (db.getIsMockDB()) {
      const prod = {
        id: 'prod-' + genId(),
        name,
        seller_id: sellerId,
        category_id: categoryId,
        subcategory_id: subcategoryId,
        quantity: parseFloat(quantity),
        unit,
        price: parseFloat(price),
        description,
        state,
        city,
        availability_date: availabilityDate || new Date(),
        quality_grade: qualityGrade || 'A',
        status: status || 'ACTIVE',
        images: JSON.parse(safeImages),
        documents: JSON.parse(safeDocs),
        created_at: new Date(),
        updated_at: new Date()
      };
      db.mockState.products.push(prod);
      return prod;
    }

    const q = `
      INSERT INTO products (name, seller_id, category_id, subcategory_id, quantity, unit, price, description, state, city, availability_date, quality_grade, status, images, documents)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb, $15::jsonb)
      RETURNING *
    `;
    const params = [name, sellerId, categoryId, subcategoryId, quantity, unit, price, description, state, city, availabilityDate, qualityGrade, status || 'ACTIVE', safeImages, safeDocs];
    const res = await db.query(q, params);
    return res.rows[0];
  },

  async update(id, updates) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.products.findIndex(p => p.id === id);
      if (idx === -1) return null;
      const updated = { ...db.mockState.products[idx], ...updates, updated_at: new Date() };
      db.mockState.products[idx] = updated;
      return updated;
    }

    const fields = [];
    const params = [id];
    let counter = 2;

    for (const [key, val] of Object.entries(updates)) {
      if (key === 'images' || key === 'documents') {
        fields.push(`${key} = $${counter}::jsonb`);
        params.push(JSON.stringify(val));
      } else {
        fields.push(`${key} = $${counter}`);
        params.push(val);
      }
      counter++;
    }

    const q = `UPDATE products SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $1 RETURNING *`;
    const res = await db.query(q, params);
    return res.rows[0] || null;
  },

  async delete(id) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.products.findIndex(p => p.id === id);
      if (idx === -1) return false;
      // Safe mark as DELETED to preserve integrity
      db.mockState.products[idx].status = 'DELETED';
      return true;
    }
    const res = await db.query("UPDATE products SET status = 'DELETED' WHERE id = $1", [id]);
    return res.rowCount > 0;
  },

  async countBySellerId(sellerId) {
    if (db.getIsMockDB()) {
      return db.mockState.products.filter(p => p.seller_id === sellerId && p.status !== 'DELETED' && p.status !== 'DRAFT').length;
    }
    const res = await db.query("SELECT COUNT(*) FROM products WHERE seller_id = $1 AND status != 'DELETED' AND status != 'DRAFT'", [sellerId]);
    return parseInt(res.rows[0].count);
  },

  async queryMarketplace(filters) {
    const { search, categoryId, state, city, sort, page = 1, limit = 10 } = filters;
    const offset = (page - 1) * limit;

    if (db.getIsMockDB()) {
      let list = db.mockState.products.filter(p => p.status === 'ACTIVE');
      
      if (categoryId) {
        list = list.filter(p => p.category_id === categoryId);
      }
      if (state) {
        list = list.filter(p => p.state && p.state.toLowerCase() === state.toLowerCase());
      }
      if (city) {
        list = list.filter(p => p.city && p.city.toLowerCase().includes(city.toLowerCase()));
      }
      if (search) {
        const queryStr = search.toLowerCase();
        list = list.filter(p => 
          p.name.toLowerCase().includes(queryStr) || 
          (p.description && p.description.toLowerCase().includes(queryStr))
        );
      }

      // Sorting
      if (sort === 'price_asc') {
        list.sort((a, b) => a.price - b.price);
      } else if (sort === 'price_desc') {
        list.sort((a, b) => b.price - a.price);
      } else {
        // default newest
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }

      const total = list.length;
      const paginated = list.slice(offset, offset + limit).map(p => {
        const seller = db.mockState.users.find(u => u.id === p.seller_id);
        const category = db.mockState.categories.find(c => c.id === p.category_id);
        return {
          ...p,
          seller_name: seller ? seller.full_name : 'Farmer',
          category_name: category ? category.name : ''
        };
      });

      return { products: paginated, total, page, pages: Math.ceil(total / limit) };
    }

    // Real PG query formulation with dynamic SQL injections prevention
    let whereClauses = ["p.status = 'ACTIVE'"];
    let params = [];
    let counter = 1;

    if (categoryId) {
      whereClauses.push(`p.category_id = $${counter}`);
      params.push(categoryId);
      counter++;
    }
    if (state) {
      whereClauses.push(`p.state ILIKE $${counter}`);
      params.push(state);
      counter++;
    }
    if (city) {
      whereClauses.push(`p.city ILIKE $${counter}`);
      params.push(`%${city}%`);
      counter++;
    }
    if (search) {
      whereClauses.push(`(p.name ILIKE $${counter} OR p.description ILIKE $${counter})`);
      params.push(`%${search}%`);
      counter++;
    }

    const whereStr = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    
    let orderStr = 'ORDER BY p.created_at DESC';
    if (sort === 'price_asc') orderStr = 'ORDER BY p.price ASC';
    if (sort === 'price_desc') orderStr = 'ORDER BY p.price DESC';

    // Get Total Count
    const countRes = await db.query(`SELECT COUNT(*) FROM products p ${whereStr}`, params);
    const total = parseInt(countRes.rows[0].count);

    // Get Paginated lists
    const queryParams = [...params, limit, offset];
    const dataRes = await db.query(`
      SELECT p.*, u.full_name as seller_name, c.name as category_name
      FROM products p
      LEFT JOIN users u ON p.seller_id = u.id
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereStr}
      ${orderStr}
      LIMIT $${counter} OFFSET $${counter+1}
    `, queryParams);

    return {
      products: dataRes.rows,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit)
    };
  },

  async getSellerProducts(sellerId) {
    if (db.getIsMockDB()) {
      return db.mockState.products.filter(p => p.seller_id === sellerId && p.status !== 'DELETED');
    }
    const res = await db.query("SELECT * FROM products WHERE seller_id = $1 AND status != 'DELETED' ORDER BY created_at DESC", [sellerId]);
    return res.rows;
  },

  async getAllAdmin() {
    if (db.getIsMockDB()) {
      return db.mockState.products.filter(p => p.status !== 'DELETED').map(p => {
        const seller = db.mockState.users.find(u => u.id === p.seller_id);
        return {
          ...p,
          seller_name: seller ? seller.full_name : 'Farmer'
        };
      });
    }
    const res = await db.query(`
      SELECT p.*, u.full_name as seller_name
      FROM products p
      LEFT JOIN users u ON p.seller_id = u.id
      WHERE p.status != 'DELETED'
      ORDER BY p.created_at DESC
    `);
    return res.rows;
  }
};

// ==========================================
// 4. BID & NEGOTIATION REPOSITORY
// ==========================================
const BidRepository = {
  async findById(id) {
    if (db.getIsMockDB()) {
      const bid = db.mockState.bids.find(b => b.id === id);
      if (!bid) return null;
      const product = db.mockState.products.find(p => p.id === bid.product_id);
      const buyer = db.mockState.users.find(u => u.id === bid.buyer_id);
      const seller = product ? db.mockState.users.find(u => u.id === product.seller_id) : null;
      return {
        ...bid,
        product_name: product ? product.name : 'Unknown Product',
        buyer_name: buyer ? buyer.full_name : 'Buyer',
        seller_name: seller ? seller.full_name : 'Seller',
        seller_id: seller ? seller.id : null,
        product_price: product ? product.price : 0
      };
    }
    const q = `
      SELECT b.*, p.name as product_name, p.seller_id, p.price as product_price,
             u_buy.full_name as buyer_name, u_sell.full_name as seller_name
      FROM bids b
      JOIN products p ON b.product_id = p.id
      JOIN users u_buy ON b.buyer_id = u_buy.id
      JOIN users u_sell ON p.seller_id = u_sell.id
      WHERE b.id = $1
    `;
    const res = await db.query(q, [id]);
    return res.rows[0] || null;
  },

  async create({ productId, buyerId, bidAmount, quantity }) {
    // ENFORCE subscription limits
    const sub = await SubscriptionRepository.getActiveByUserId(buyerId);
    const activeBidsCount = await this.countActiveByBuyerId(buyerId);
    
    let limit = 5; // Free limit
    if (sub && sub.plan_type === 'PREMIUM') limit = 50;
    if (sub && sub.plan_type === 'ENTERPRISE') limit = 9999;
    
    if (activeBidsCount >= limit) {
      throw new Error(`Your subscription plan (${sub ? sub.plan_type : 'FREE'}) limits you to maximum ${limit} active bids. Please upgrade.`);
    }

    // Default bid expiry = 7 days
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 7);

    if (db.getIsMockDB()) {
      const bid = {
        id: 'bid-' + genId(),
        product_id: productId,
        buyer_id: buyerId,
        bid_amount: parseFloat(bidAmount),
        quantity: parseFloat(quantity),
        status: 'PENDING',
        expiry_date: expiryDate,
        created_at: new Date(),
        updated_at: new Date()
      };
      db.mockState.bids.push(bid);
      return bid;
    }

    const q = `
      INSERT INTO bids (product_id, buyer_id, bid_amount, quantity, expiry_date, status)
      VALUES ($1, $2, $3, $4, $5, 'PENDING')
      RETURNING *
    `;
    const res = await db.query(q, [productId, buyerId, bidAmount, quantity, expiryDate]);
    return res.rows[0];
  },

  async countActiveByBuyerId(buyerId) {
    if (db.getIsMockDB()) {
      return db.mockState.bids.filter(b => b.buyer_id === buyerId && b.status === 'PENDING').length;
    }
    const res = await db.query("SELECT COUNT(*) FROM bids WHERE buyer_id = $1 AND status = 'PENDING'", [buyerId]);
    return parseInt(res.rows[0].count);
  },

  async updateStatus(id, status) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.bids.findIndex(b => b.id === id);
      if (idx === -1) return null;
      db.mockState.bids[idx].status = status;
      db.mockState.bids[idx].updated_at = new Date();
      return db.mockState.bids[idx];
    }
    const res = await db.query('UPDATE bids SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *', [id, status]);
    return res.rows[0];
  },

  async getProductBids(productId) {
    if (db.getIsMockDB()) {
      return db.mockState.bids.filter(b => b.product_id === productId).map(b => {
        const buyer = db.mockState.users.find(u => u.id === b.buyer_id);
        return {
          ...b,
          buyer_name: buyer ? buyer.full_name : 'Farmer Buyer'
        };
      });
    }
    const q = `
      SELECT b.*, u.full_name as buyer_name
      FROM bids b
      JOIN users u ON b.buyer_id = u.id
      WHERE b.product_id = $1
      ORDER BY b.created_at DESC
    `;
    const res = await db.query(q, [productId]);
    return res.rows[0] ? res.rows : [];
  },

  async getBuyerBids(buyerId) {
    if (db.getIsMockDB()) {
      return db.mockState.bids.filter(b => b.buyer_id === buyerId).map(b => {
        const product = db.mockState.products.find(p => p.id === b.product_id);
        return {
          ...b,
          product_name: product ? product.name : 'Unknown Product'
        };
      });
    }
    const q = `
      SELECT b.*, p.name as product_name
      FROM bids b
      JOIN products p ON b.product_id = p.id
      WHERE b.buyer_id = $1
      ORDER BY b.created_at DESC
    `;
    const res = await db.query(q, [buyerId]);
    return res.rows;
  },

  async getSellerBids(sellerId) {
    if (db.getIsMockDB()) {
      const products = db.mockState.products.filter(p => p.seller_id === sellerId).map(p => p.id);
      return db.mockState.bids.filter(b => products.includes(b.product_id)).map(b => {
        const product = db.mockState.products.find(p => p.id === b.product_id);
        const buyer = db.mockState.users.find(u => u.id === b.buyer_id);
        return {
          ...b,
          product_name: product ? product.name : '',
          buyer_name: buyer ? buyer.full_name : ''
        };
      });
    }
    const q = `
      SELECT b.*, p.name as product_name, u.full_name as buyer_name
      FROM bids b
      JOIN products p ON b.product_id = p.id
      JOIN users u ON b.buyer_id = u.id
      WHERE p.seller_id = $1
      ORDER BY b.created_at DESC
    `;
    const res = await db.query(q, [sellerId]);
    return res.rows;
  },

  // Negotiations (Timeline offer exchanges)
  async addNegotiation({ bidId, senderId, counterAmount, counterQuantity, remarks }) {
    if (db.getIsMockDB()) {
      const neg = {
        id: 'neg-' + genId(),
        bid_id: bidId,
        sender_id: senderId,
        counter_amount: parseFloat(counterAmount),
        counter_quantity: parseFloat(counterQuantity),
        remarks,
        created_at: new Date()
      };
      db.mockState.negotiations.push(neg);
      
      // Update basic bid records to reflect negotiation status
      const bidIdx = db.mockState.bids.findIndex(b => b.id === bidId);
      if (bidIdx !== -1) {
        db.mockState.bids[bidIdx].status = 'COUNTERED';
        db.mockState.bids[bidIdx].bid_amount = parseFloat(counterAmount);
        db.mockState.bids[bidIdx].quantity = parseFloat(counterQuantity);
        db.mockState.bids[bidIdx].updated_at = new Date();
      }
      return neg;
    }

    await db.query('BEGIN');
    try {
      const q = `
        INSERT INTO negotiations (bid_id, sender_id, counter_amount, counter_quantity, remarks)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `;
      const res = await db.query(q, [bidId, senderId, counterAmount, counterQuantity, remarks]);
      
      // Update bid parent status
      await db.query('UPDATE bids SET status = $2, bid_amount = $3, quantity = $4, updated_at = NOW() WHERE id = $1', [bidId, 'COUNTERED', counterAmount, counterQuantity]);
      await db.query('COMMIT');
      return res.rows[0];
    } catch (e) {
      await db.query('ROLLBACK');
      throw e;
    }
  },

  async getNegotiationTimeline(bidId) {
    if (db.getIsMockDB()) {
      return db.mockState.negotiations
        .filter(n => n.bid_id === bidId)
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map(n => {
          const sender = db.mockState.users.find(u => u.id === n.sender_id);
          return {
            ...n,
            sender_name: sender ? sender.full_name : ''
          };
        });
    }
    const q = `
      SELECT n.*, u.full_name as sender_name
      FROM negotiations n
      JOIN users u ON n.sender_id = u.id
      WHERE n.bid_id = $1
      ORDER BY n.created_at ASC
    `;
    const res = await db.query(q, [bidId]);
    return res.rows;
  },

  async autoExpireBids() {
    if (db.getIsMockDB()) {
      const now = new Date();
      let expiredCount = 0;
      db.mockState.bids.forEach(b => {
        if (b.status === 'PENDING' && new Date(b.expiry_date) < now) {
          b.status = 'EXPIRED';
          b.updated_at = now;
          expiredCount++;
        }
      });
      return expiredCount;
    }
    const res = await db.query(`
      UPDATE bids SET status = 'EXPIRED', updated_at = NOW()
      WHERE status = 'PENDING' AND expiry_date < NOW()
    `);
    return res.rowCount;
  }
};

// ==========================================
// 5. MESSAGE / CHAT REPOSITORY
// ==========================================
const MessageRepository = {
  async getChatsForUser(userId) {
    if (db.getIsMockDB()) {
      // Return distinct active dialog partners with latest content
      const dialogs = new Map();
      const msgs = db.mockState.messages.filter(m => m.sender_id === userId || m.receiver_id === userId);
      
      // Sort oldest to newest to ensure latest replaces earlier in map
      msgs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      
      msgs.forEach(m => {
        const peerId = m.sender_id === userId ? m.receiver_id : m.sender_id;
        const peer = db.mockState.users.find(u => u.id === peerId);
        const product = db.mockState.products.find(p => p.id === m.product_id);
        
        dialogs.set(peerId, {
          peer_id: peerId,
          peer_name: peer ? peer.full_name : 'Deleted User',
          peer_role: peer ? peer.role : '',
          last_message: m.content,
          last_timestamp: m.created_at,
          product_id: m.product_id,
          product_name: product ? product.name : '',
          is_read: m.receiver_id === userId ? m.is_read : true
        });
      });
      return Array.from(dialogs.values()).sort((a, b) => new Date(b.last_timestamp) - new Date(a.last_timestamp));
    }

    const q = `
      WITH LatestMessages AS (
        SELECT id, sender_id, receiver_id, product_id, content, created_at, is_read,
               ROW_NUMBER() OVER (
                 PARTITION BY LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id)
                 ORDER BY created_at DESC
               ) as rn
        FROM messages
        WHERE sender_id = $1 OR receiver_id = $1
      )
      SELECT lm.*, 
             u.full_name as peer_name, u.role as peer_role, u.id as peer_id,
             p.name as product_name
      FROM LatestMessages lm
      JOIN users u ON u.id = CASE WHEN lm.sender_id = $1 THEN lm.receiver_id ELSE lm.sender_id END
      LEFT JOIN products p ON lm.product_id = p.id
      WHERE lm.rn = 1
      ORDER BY lm.created_at DESC
    `;
    const res = await db.query(q, [userId]);
    return res.rows;
  },

  async getConversation(userId, peerId, productId = null) {
    if (db.getIsMockDB()) {
      let msgs = db.mockState.messages.filter(m => 
        (m.sender_id === userId && m.receiver_id === peerId) ||
        (m.sender_id === peerId && m.receiver_id === userId)
      );
      if (productId) {
        msgs = msgs.filter(m => m.product_id === productId);
      }
      
      // Auto mark incoming messages as read
      msgs.forEach(m => {
        if (m.receiver_id === userId) {
          m.is_read = true;
        }
      });
      
      return msgs.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    // Set Read Status
    await db.query(`
      UPDATE messages SET is_read = true 
      WHERE receiver_id = $1 AND sender_id = $2 AND is_read = false
    `, [userId, peerId]);

    let q = `
      SELECT m.*, u_send.full_name as sender_name, u_rec.full_name as receiver_name
      FROM messages m
      JOIN users u_send ON m.sender_id = u_send.id
      JOIN users u_rec ON m.receiver_id = u_rec.id
      WHERE ((m.sender_id = $1 AND m.receiver_id = $2) OR (m.sender_id = $2 AND m.receiver_id = $1))
    `;
    let params = [userId, peerId];
    if (productId) {
      q += ' AND m.product_id = $3';
      params.push(productId);
    }
    q += ' ORDER BY m.created_at ASC';

    const res = await db.query(q, params);
    return res.rows;
  },

  async create({ senderId, receiverId, productId, bidId, content, attachmentUrl }) {
    if (db.getIsMockDB()) {
      const msg = {
        id: 'msg-' + genId(),
        sender_id: senderId,
        receiver_id: receiverId,
        product_id: productId,
        bid_id: bidId,
        content,
        attachment_url: attachmentUrl || '',
        is_read: false,
        created_at: new Date()
      };
      db.mockState.messages.push(msg);
      return msg;
    }
    const q = `
      INSERT INTO messages (sender_id, receiver_id, product_id, bid_id, content, attachment_url)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const res = await db.query(q, [senderId, receiverId, productId, bidId, content, attachmentUrl]);
    return res.rows[0];
  }
};

// ==========================================
// 6. SUBSCRIPTION REPOSITORY
// ==========================================
const SubscriptionRepository = {
  async getActiveByUserId(userId) {
    if (db.getIsMockDB()) {
      return db.mockState.subscriptions.find(s => s.user_id === userId && s.status === 'ACTIVE') || { plan_type: 'FREE' };
    }
    const res = await db.query("SELECT * FROM subscriptions WHERE user_id = $1 AND status = 'ACTIVE' LIMIT 1", [userId]);
    return res.rows[0] || { plan_type: 'FREE' };
  },

  async create({ userId, planType }) {
    let durationDays = 36500; // Free = virtual infinity
    if (planType === 'PREMIUM') durationDays = 30;
    if (planType === 'ENTERPRISE') durationDays = 365;

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + durationDays);

    if (db.getIsMockDB()) {
      // Invalidate existing active plans
      db.mockState.subscriptions.forEach(s => {
        if (s.user_id === userId && s.status === 'ACTIVE') s.status = 'EXPIRED';
      });

      const sub = {
        id: 'sub-' + genId(),
        user_id: userId,
        plan_type: planType,
        start_date: new Date(),
        end_date: endDate,
        auto_renew: true,
        status: 'ACTIVE',
        created_at: new Date()
      };
      db.mockState.subscriptions.push(sub);
      return sub;
    }

    await db.query('BEGIN');
    try {
      // Deactivate older plans
      await db.query("UPDATE subscriptions SET status = 'EXPIRED' WHERE user_id = $1 AND status = 'ACTIVE'", [userId]);
      const q = `
        INSERT INTO subscriptions (user_id, plan_type, end_date, status)
        VALUES ($1, $2, $3, 'ACTIVE')
        RETURNING *
      `;
      const res = await db.query(q, [userId, planType, endDate]);
      await db.query('COMMIT');
      return res.rows[0];
    } catch (e) {
      await db.query('ROLLBACK');
      throw e;
    }
  },

  async update(id, updates) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.subscriptions.findIndex(s => s.id === id);
      if (idx === -1) return null;
      db.mockState.subscriptions[idx] = { ...db.mockState.subscriptions[idx], ...updates };
      return db.mockState.subscriptions[idx];
    }
    const fields = [];
    const params = [id];
    let counter = 2;
    for (const [key, val] of Object.entries(updates)) {
      fields.push(`${key} = $${counter}`);
      params.push(val);
      counter++;
    }
    const q = `UPDATE subscriptions SET ${fields.join(', ')} WHERE id = $1 RETURNING *`;
    const res = await db.query(q, params);
    return res.rows[0];
  },

  async listAll() {
    if (db.getIsMockDB()) {
      return db.mockState.subscriptions.map(s => {
        const u = db.mockState.users.find(usr => usr.id === s.user_id);
        return { ...s, user_name: u ? u.full_name : '' };
      });
    }
    const q = `
      SELECT s.*, u.full_name as user_name
      FROM subscriptions s
      JOIN users u ON s.user_id = u.id
      ORDER BY s.created_at DESC
    `;
    const res = await db.query(q);
    return res.rows;
  }
};

// ==========================================
// 7. NOTIFICATION REPOSITORY
// ==========================================
const NotificationRepository = {
  async create({ userId, type, title, content }) {
    if (db.getIsMockDB()) {
      const notif = {
        id: 'notif-' + genId(),
        user_id: userId,
        type: type || 'INFO',
        title,
        content,
        is_read: false,
        created_at: new Date()
      };
      db.mockState.notifications.push(notif);
      return notif;
    }
    const q = `
      INSERT INTO notifications (user_id, type, title, content)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    const res = await db.query(q, [userId, type || 'INFO', title, content]);
    return res.rows[0];
  },

  async getForUser(userId) {
    if (db.getIsMockDB()) {
      return db.mockState.notifications
        .filter(n => n.user_id === userId)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    const res = await db.query('SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return res.rows;
  },

  async markAllRead(userId) {
    if (db.getIsMockDB()) {
      db.mockState.notifications.forEach(n => {
        if (n.user_id === userId) n.is_read = true;
      });
      return true;
    }
    await db.query('UPDATE notifications SET is_read = true WHERE user_id = $1', [userId]);
    return true;
  }
};

// ==========================================
// 8. WISHLIST REPOSITORY
// ==========================================
const WishlistRepository = {
  async add(userId, productId) {
    if (db.getIsMockDB()) {
      const exists = db.mockState.wishlists.find(w => w.user_id === userId && w.product_id === productId);
      if (exists) return exists;
      const w = {
        id: 'wish-' + genId(),
        user_id: userId,
        product_id: productId,
        created_at: new Date()
      };
      db.mockState.wishlists.push(w);
      return w;
    }
    const q = 'INSERT INTO wishlists (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *';
    const res = await db.query(q, [userId, productId]);
    return res.rows[0] || { user_id: userId, product_id: productId };
  },

  async remove(userId, productId) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.wishlists.findIndex(w => w.user_id === userId && w.product_id === productId);
      if (idx === -1) return false;
      db.mockState.wishlists.splice(idx, 1);
      return true;
    }
    const res = await db.query('DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2', [userId, productId]);
    return res.rowCount > 0;
  },

  async countByUserId(userId) {
    if (db.getIsMockDB()) {
      return db.mockState.wishlists.filter(w => w.user_id === userId).length;
    }
    const res = await db.query('SELECT COUNT(*) FROM wishlists WHERE user_id = $1', [userId]);
    return parseInt(res.rows[0].count);
  },

  async listByUser(userId) {
    if (db.getIsMockDB()) {
      const listIds = db.mockState.wishlists.filter(w => w.user_id === userId).map(w => w.product_id);
      return db.mockState.products.filter(p => listIds.includes(p.id) && p.status === 'ACTIVE').map(p => {
        const seller = db.mockState.users.find(u => u.id === p.seller_id);
        return { ...p, seller_name: seller ? seller.full_name : '' };
      });
    }
    const q = `
      SELECT p.*, u.full_name as seller_name
      FROM wishlists w
      JOIN products p ON w.product_id = p.id
      JOIN users u ON p.seller_id = u.id
      WHERE w.user_id = $1 AND p.status = 'ACTIVE'
      ORDER BY w.created_at DESC
    `;
    const res = await db.query(q, [userId]);
    return res.rows;
  }
};

// ==========================================
// 9. ACTIVITY LOGGER REPOSITORY
// ==========================================
const ActivityLogRepository = {
  async log(userId, action, details, ipAddress = '127.0.0.1') {
    if (db.getIsMockDB()) {
      const item = {
        id: 'act-' + genId(),
        user_id: userId,
        action,
        details,
        ip_address: ipAddress,
        created_at: new Date()
      };
      db.mockState.activityLogs.push(item);
      return item;
    }
    const q = 'INSERT INTO activity_logs (user_id, action, details, ip_address) VALUES ($1, $2, $3, $4) RETURNING *';
    const res = await db.query(q, [userId, action, details, ipAddress]);
    return res.rows[0];
  },

  async listAll(limit = 100) {
    if (db.getIsMockDB()) {
      return db.mockState.activityLogs
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, limit)
        .map(a => {
          const u = db.mockState.users.find(usr => usr.id === a.user_id);
          return { ...a, user_name: u ? u.full_name : 'System/Guest' };
        });
    }
    const q = `
      SELECT a.*, u.full_name as user_name
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT $1
    `;
    const res = await db.query(q, [limit]);
    return res.rows;
  }
};

// ==========================================
// 10. HELPDESK REPOSITORY
// ==========================================
const HelpdeskRepository = {
  async create({ userId, subject, description, priority }) {
    if (db.getIsMockDB()) {
      const ticket = {
        id: 'tkt-' + genId(),
        user_id: userId,
        subject,
        description,
        priority: priority || 'MEDIUM',
        status: 'OPEN',
        created_at: new Date(),
        updated_at: new Date()
      };
      db.mockState.helpdeskTickets.push(ticket);
      return ticket;
    }
    const q = `
      INSERT INTO helpdesk_tickets (user_id, subject, description, priority, status)
      VALUES ($1, $2, $3, $4, 'OPEN')
      RETURNING *
    `;
    const res = await db.query(q, [userId, subject, description, priority]);
    return res.rows[0];
  },

  async getForUser(userId) {
    if (db.getIsMockDB()) {
      return db.mockState.helpdeskTickets.filter(t => t.user_id === userId);
    }
    const res = await db.query('SELECT * FROM helpdesk_tickets WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return res.rows;
  },

  async listAll() {
    if (db.getIsMockDB()) {
      return db.mockState.helpdeskTickets.map(t => {
        const u = db.mockState.users.find(usr => usr.id === t.user_id);
        return { ...t, user_name: u ? u.full_name : '' };
      });
    }
    const q = `
      SELECT t.*, u.full_name as user_name
      FROM helpdesk_tickets t
      JOIN users u ON t.user_id = u.id
      ORDER BY t.created_at DESC
    `;
    const res = await db.query(q);
    return res.rows;
  },

  async updateStatus(id, status) {
    if (db.getIsMockDB()) {
      const idx = db.mockState.helpdeskTickets.findIndex(t => t.id === id);
      if (idx === -1) return null;
      db.mockState.helpdeskTickets[idx].status = status;
      db.mockState.helpdeskTickets[idx].updated_at = new Date();
      return db.mockState.helpdeskTickets[idx];
    }
    const res = await db.query('UPDATE helpdesk_tickets SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *', [id, status]);
    return res.rows[0];
  }
};

module.exports = {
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
};
