const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const crypto = require('crypto');

dotenv.config();

let pool = null;
let isMockDB = false;

// Dynamic Mock database state
const mockState = {
  users: [],
  categories: [],
  subcategories: [],
  products: [],
  bids: [],
  negotiations: [],
  messages: [],
  subscriptions: [],
  notifications: [],
  activityLogs: [],
  wishlists: [],
  helpdeskTickets: []
};

// Initialize MySQL Promise Pool
const dbUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/farmer_db';
try {
  pool = mysql.createPool(dbUrl);
} catch (error) {
  console.warn('MySQL Pool initialization failed. Switching to in-memory Mock DB fallback.', error.message);
  isMockDB = true;
}

// SQL translator PG to MySQL
const translateQuery = (sql, params = []) => {
  let queryText = sql.trim();
  
  // 1. Transaction keyword mapping
  if (queryText.toUpperCase() === 'BEGIN') {
    return { sql: 'START TRANSACTION', params };
  }
  if (queryText.toUpperCase() === 'COMMIT') {
    return { sql: 'COMMIT', params };
  }
  if (queryText.toUpperCase() === 'ROLLBACK') {
    return { sql: 'ROLLBACK', params };
  }

  // 2. PG Wishlists Conflict Safeguards
  if (queryText.toUpperCase().includes('ON CONFLICT DO NOTHING')) {
    queryText = queryText.replace(/ON CONFLICT DO NOTHING/gi, '');
    queryText = queryText.replace(/INSERT INTO/gi, 'INSERT IGNORE INTO');
  }

  // 3. RETURNING * check and extraction
  let returningTable = null;
  let isInsert = false;
  let isUpdate = false;
  
  if (queryText.toUpperCase().includes('RETURNING *')) {
    queryText = queryText.replace(/RETURNING\s+\*/gi, '').trim();
    if (queryText.toUpperCase().startsWith('INSERT')) {
      isInsert = true;
      const match = queryText.match(/INSERT\s+INTO\s+(\w+)/i);
      if (match) returningTable = match[1];
    } else if (queryText.toUpperCase().startsWith('UPDATE')) {
      isUpdate = true;
      const match = queryText.match(/UPDATE\s+(\w+)/i);
      if (match) returningTable = match[1];
    }
  }

  // 4. Positional placeholder mapping from $X to ?
  const matches = [];
  const regex = /\$(\d+)/g;
  let match;
  while ((match = regex.exec(queryText)) !== null) {
    matches.push(parseInt(match[1]));
  }
  
  let mysqlParams = params;
  let mysqlSql = queryText;
  
  if (matches.length > 0) {
    mysqlParams = matches.map(index => params[index - 1]);
    mysqlSql = queryText.replace(/\$(\d+)/g, '?');
  }

  // 5. Dynamic UUID key injector for INSERT statements
  if (isInsert && returningTable) {
    const colMatch = mysqlSql.match(/INSERT\s+(?:IGNORE\s+)?INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i);
    if (colMatch) {
      const table = colMatch[1];
      const cols = colMatch[2].split(',').map(c => c.trim().toLowerCase());
      if (!cols.includes('id')) {
        const newId = crypto.randomUUID();
        const newCols = 'id, ' + colMatch[2];
        const newVals = '?, ' + colMatch[3];
        mysqlSql = mysqlSql.replace(
          /INSERT\s+(?:IGNORE\s+)?INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/i,
          `INSERT INTO ${table} (${newCols}) VALUES (${newVals})`
        );
        mysqlParams = [newId, ...mysqlParams];
      }
    }
  }

  // 6. JSONB removals
  mysqlSql = mysqlSql.replace(/::jsonb/gi, '');
  
  // 7. ILIKE mappings (MySQL is case insensitive by default for LIKE, so replace ILIKE with LIKE)
  mysqlSql = mysqlSql.replace(/\bILIKE\b/gi, 'LIKE');

  return {
    sql: mysqlSql,
    params: mysqlParams,
    isInsert,
    isUpdate,
    returningTable
  };
};

const query = async (text, params = []) => {
  if (isMockDB) {
    return { rows: [] };
  }
  try {
    const translated = translateQuery(text, params);
    
    // Execute SQL
    const [result] = await pool.query(translated.sql, translated.params);
    
    // Simulate RETURNING * behavior
    if (translated.returningTable) {
      let rowId = null;
      if (translated.isInsert) {
        rowId = translated.params[0]; // JavaScript prepended randomUUID
      } else if (translated.isUpdate) {
        rowId = params[0]; // original update parameters has id as first element
      }
      
      if (rowId) {
        const [selectRows] = await pool.query(`SELECT * FROM ${translated.returningTable} WHERE id = ?`, [rowId]);
        return { rows: selectRows };
      }
    }

    // Wrap in rows format for PostgreSQL query result compatible interfaces
    const rows = Array.isArray(result) ? result : [];
    return {
      rows,
      rowCount: result.affectedRows || rows.length
    };
  } catch (error) {
    console.warn(`SQL Query failed: "${text.substring(0, 80)}...". Error: ${error.message}.`);
    throw error;
  }
};

const checkConnection = async () => {
  if (isMockDB) return false;
  try {
    const conn = await pool.getConnection();
    conn.release();
    console.log('MySQL Database connected successfully.');
    return true;
  } catch (error) {
    console.warn('Failed to connect to MySQL. Using Mock Database instead.');
    isMockDB = true;
    return false;
  }
};

// Initial MySQL schema DDL
const initializeSchema = async () => {
  if (isMockDB) {
    console.log('Mock DB mode: Skipping structural schema creation.');
    seedMockData();
    return;
  }

  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      full_name VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL,
      phone VARCHAR(50),
      company_name VARCHAR(255),
      address TEXT,
      city VARCHAR(100),
      state VARCHAR(100),
      zip_code VARCHAR(20),
      status VARCHAR(50) DEFAULT 'ACTIVE',
      email_verified BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS categories (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      slug VARCHAR(255) UNIQUE NOT NULL,
      description TEXT,
      status VARCHAR(50) DEFAULT 'ACTIVE',
      is_custom BOOLEAN DEFAULT false,
      created_by VARCHAR(36),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS subcategories (
      id VARCHAR(36) PRIMARY KEY,
      category_id VARCHAR(36) REFERENCES categories(id) ON DELETE CASCADE,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS products (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      seller_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      category_id VARCHAR(36) REFERENCES categories(id) ON DELETE SET NULL,
      subcategory_id VARCHAR(36) REFERENCES subcategories(id) ON DELETE SET NULL,
      quantity DECIMAL(10,2) NOT NULL,
      unit VARCHAR(50) NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      description TEXT,
      state VARCHAR(100),
      city VARCHAR(100),
      availability_date DATE,
      quality_grade VARCHAR(10),
      status VARCHAR(50) DEFAULT 'ACTIVE',
      images JSON,
      documents JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS bids (
      id VARCHAR(36) PRIMARY KEY,
      product_id VARCHAR(36) REFERENCES products(id) ON DELETE CASCADE,
      buyer_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      bid_amount DECIMAL(10,2) NOT NULL,
      quantity DECIMAL(10,2) NOT NULL,
      status VARCHAR(50) DEFAULT 'PENDING',
      expiry_date TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS negotiations (
      id VARCHAR(36) PRIMARY KEY,
      bid_id VARCHAR(36) REFERENCES bids(id) ON DELETE CASCADE,
      sender_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      counter_amount DECIMAL(10,2) NOT NULL,
      counter_quantity DECIMAL(10,2) NOT NULL,
      remarks TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS messages (
      id VARCHAR(36) PRIMARY KEY,
      sender_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      receiver_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      product_id VARCHAR(36) REFERENCES products(id) ON DELETE SET NULL,
      bid_id VARCHAR(36) REFERENCES bids(id) ON DELETE SET NULL,
      content TEXT NOT NULL,
      attachment_url VARCHAR(255),
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS subscriptions (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      plan_type VARCHAR(50) NOT NULL,
      start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      end_date TIMESTAMP NULL,
      auto_renew BOOLEAN DEFAULT true,
      status VARCHAR(50) DEFAULT 'ACTIVE',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(50) DEFAULT 'INFO',
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS activity_logs (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
      action VARCHAR(255) NOT NULL,
      details TEXT,
      ip_address VARCHAR(50),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS wishlists (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      product_id VARCHAR(36) REFERENCES products(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, product_id)
    )`,

    `CREATE TABLE IF NOT EXISTS helpdesk_tickets (
      id VARCHAR(36) PRIMARY KEY,
      user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
      subject VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      priority VARCHAR(50) DEFAULT 'MEDIUM',
      status VARCHAR(50) DEFAULT 'OPEN',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  ];

  try {
    for (const tableDdl of tables) {
      await query(tableDdl);
    }
    console.log('MySQL schema tables checked/created successfully.');
    
    // Check if categories are empty to seed defaults
    const cats = await query('SELECT count(*) as count FROM categories');
    if (parseInt(cats.rows[0].count) === 0) {
      await seedMysqlData();
    }
  } catch (error) {
    console.error('Error generating MySQL schema database tables. Falling back to Mock DB.', error.message);
    isMockDB = true;
    seedMockData();
  }
};

const seedMysqlData = async () => {
  try {
    await query(`
      INSERT INTO categories (id, name, slug, description, status, is_custom) VALUES
      ('${crypto.randomUUID()}', 'Grains & Cereals', 'grains-cereals', 'Wheat, rice, barley, oats, and maize products', 'ACTIVE', false),
      ('${crypto.randomUUID()}', 'Fruits & Berries', 'fruits-berries', 'Organic and orchard fresh apples, oranges, berries', 'ACTIVE', false),
      ('${crypto.randomUUID()}', 'Vegetables & Greens', 'vegetables-greens', 'Fresh organic root crops, leafy greens, legumes', 'ACTIVE', false),
      ('${crypto.randomUUID()}', 'Dairy & Poultry', 'dairy-poultry', 'Farm-fresh milk, cheese, eggs, and associated items', 'ACTIVE', false),
      ('${crypto.randomUUID()}', 'Livestock', 'livestock', 'Cattle, sheep, poultry and organic stock', 'ACTIVE', false)
    `);
    console.log('Successfully seeded default categories into MySQL.');
  } catch (e) {
    console.error('Error seeding categories', e.message);
  }
};

const seedMockData = () => {
  if (mockState.categories.length > 0) return;
  mockState.categories = [
    { id: 'cat-1', name: 'Grains & Cereals', slug: 'grains-cereals', description: 'Wheat, rice, barley, oats, and maize', status: 'ACTIVE', is_custom: false, created_at: new Date() },
    { id: 'cat-2', name: 'Fruits & Berries', slug: 'fruits-berries', description: 'Organic apples, oranges, berries', status: 'ACTIVE', is_custom: false, created_at: new Date() },
    { id: 'cat-3', name: 'Vegetables & Greens', slug: 'vegetables-greens', description: 'Fresh organic greens, roots, tubers', status: 'ACTIVE', is_custom: false, created_at: new Date() },
    { id: 'cat-4', name: 'Dairy & Poultry', slug: 'dairy-poultry', description: 'Fresh eggs, butter, cheese, raw milk', status: 'ACTIVE', is_custom: false, created_at: new Date() },
    { id: 'cat-5', name: 'Livestock', slug: 'livestock', description: 'Cattle, sheep, poultry', status: 'ACTIVE', is_custom: false, created_at: new Date() }
  ];
  mockState.subcategories = [
    { id: 'sub-1', category_id: 'cat-1', name: 'Organic Wheat', slug: 'organic-wheat' },
    { id: 'sub-2', category_id: 'cat-1', name: 'Basmati Rice', slug: 'basmati-rice' },
    { id: 'sub-3', category_id: 'cat-2', name: 'Fresh Apples', slug: 'fresh-apples' },
    { id: 'sub-4', category_id: 'cat-3', name: 'Red Potatoes', slug: 'red-potatoes' }
  ];
  console.log('Seeded in-memory mock data database lists.');
};

module.exports = {
  query,
  checkConnection,
  initializeSchema,
  mockState,
  getIsMockDB: () => isMockDB,
  setIsMockDB: (val) => { isMockDB = val; }
};
