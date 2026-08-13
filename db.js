const mysql = require('mysql2/promise');

// MySQL Connection Pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root', // Change if your username is different
  password: '', // <-- Update this with your MySQL password
  database: 'expense_tracker',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Initialize database table if it doesn't exist
async function initDb() {
  try {
    const connection = await pool.getConnection();
    await connection.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id VARCHAR(100) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        category VARCHAR(100) NOT NULL,
        date DATETIME NOT NULL
      )
    `);
    console.log('Database and table initialized successfully.');
    connection.release();
  } catch (err) {
    console.error('Error initializing database table:', err);
  }
}

initDb();

module.exports = pool;
