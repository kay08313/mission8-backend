const express = require("express");
const path = require("path");
const app = express();
app.use(express.json());
app.use(express.static('public'));
require('dotenv').config();
console.log(process.env.DATABASE_URL)

const cors = require('cors');
app.use(cors({
  origin: 'https://mission8-frontend-production.up.railway.app'
}));

const port = process.env.PORT || 3000

const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/recipes", async (req, res) => {
  try {
    const query = `
      SELECT r.*, u.user_name, c.categories AS category_name
      FROM kitchenbase_recipe r
      JOIN kitchenbase_user u ON r.user_id = u.id
      JOIN kitchenbase_categories c ON r.category_id = c.id
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("Error in /recipes:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/recipes', async (req, res) => {
  const { recipe_name, ingredients, instructions, user_id, category_id } = req.body;
  if (!recipe_name || !ingredients || !instructions || !user_id || !category_id) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO kitchenbase_recipe (recipe_name, ingredients, instructions, user_id, category_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [recipe_name, ingredients, instructions, user_id, category_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kitchenbase_user');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/users', async (req, res) => {
  const { user_name, user_password, login, email } = req.body;
  if (!user_name || !user_password || login === undefined || !email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO kitchenbase_user (user_name, user_password, login, email)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [user_name, user_password, login, email]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM kitchenbase_categories');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/recipes/:id', async (req, res) => {
  const id = req.params.id;
  try {
    const query = `
      SELECT r.*, u.user_name, c.categories AS category_name
      FROM kitchenbase_recipe r
      JOIN kitchenbase_user u ON r.user_id = u.id
      JOIN kitchenbase_categories c ON r.category_id = c.id
      WHERE r.id = $1
    `;
    const result = await pool.query(query, [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.post('/users/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing email or password' });

  try {
    const result = await pool.query(
      `SELECT id, user_name, email FROM kitchenbase_user WHERE email = $1 AND user_password = $2`,
      [email, password]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json(result.rows[0]); // send back user info without password
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.listen(port, () => {
  console.log(`App is listening on port ${port}`);
});
