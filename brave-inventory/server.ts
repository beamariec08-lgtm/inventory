import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("inventory.db");

// Initialize Database
db.exec(`
  DROP TABLE IF EXISTS inventory;
  DROP TABLE IF EXISTS requests;

  CREATE TABLE inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT NOT NULL,
    category TEXT NOT NULL,
    has_sizes BOOLEAN DEFAULT 1,
    quantity INTEGER DEFAULT 0,
    xs INTEGER DEFAULT 0,
    s INTEGER DEFAULT 0,
    m INTEGER DEFAULT 0,
    l INTEGER DEFAULT 0,
    xl INTEGER DEFAULT 0,
    xxl INTEGER DEFAULT 0,
    xxxl INTEGER DEFAULT 0
  );

  CREATE TABLE requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_id INTEGER,
    item_name TEXT,
    size TEXT,
    requester_name TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(item_id) REFERENCES inventory(id)
  );

  CREATE TABLE presets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    items TEXT NOT NULL -- JSON string of CartItem[]
  );
`);

// Seed initial data
const insert = db.prepare(`
  INSERT INTO inventory (name, brand, category, has_sizes, quantity, xs, s, m, l, xl, xxl, xxxl)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
insert.run("Performance Leggings", "GreenHill", "Bottoms", 1, 0, 10, 15, 20, 15, 10, 5, 2);
insert.run("Tech-Fit Hoodie", "TopTen", "Tops", 1, 0, 5, 10, 15, 15, 10, 5, 5);
insert.run("Boxing Gloves 12oz", "RDX", "Equipment", 0, 25, 0, 0, 0, 0, 0, 0, 0);
insert.run("Hand Wraps", "GreenHill", "Accessories", 0, 50, 0, 0, 0, 0, 0, 0, 0);

// Seed initial presets
const insertPreset = db.prepare(`INSERT INTO presets (name, items) VALUES (?, ?)`);
insertPreset.run("Standard Training Kit", JSON.stringify([
  { item_id: 3, item_name: "Boxing Gloves 12oz", size: null, brand: "RDX" },
  { item_id: 4, item_name: "Hand Wraps", size: null, brand: "GreenHill" }
]));

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/inventory", (req, res) => {
    const items = db.prepare("SELECT * FROM inventory").all();
    res.json(items);
  });

  app.post("/api/inventory", (req, res) => {
    const { name, brand, category, has_sizes, quantity, xs, s, m, l, xl, xxl, xxxl } = req.body;
    const info = db.prepare(`
      INSERT INTO inventory (name, brand, category, has_sizes, quantity, xs, s, m, l, xl, xxl, xxxl)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, brand, category, has_sizes ? 1 : 0, quantity || 0, xs || 0, s || 0, m || 0, l || 0, xl || 0, xxl || 0, xxxl || 0);
    res.json({ id: info.lastInsertRowid });
  });

  app.patch("/api/inventory/:id", (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    
    const allowedFields = ['name', 'brand', 'category', 'has_sizes', 'quantity', 'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl'];
    const fieldsToUpdate = Object.keys(updates).filter(field => allowedFields.includes(field));
    
    if (fieldsToUpdate.length === 0) {
      return res.status(400).json({ error: "No valid fields to update" });
    }

    const setClause = fieldsToUpdate.map(field => `${field} = ?`).join(", ");
    const values = fieldsToUpdate.map(field => updates[field]);
    values.push(id);

    try {
      db.prepare(`UPDATE inventory SET ${setClause} WHERE id = ?`).run(...values);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to update inventory" });
    }
  });

  app.get("/api/requests", (req, res) => {
    const requests = db.prepare("SELECT * FROM requests ORDER BY created_at DESC").all();
    res.json(requests);
  });

  app.post("/api/requests", (req, res) => {
    const { items, requester_name } = req.body; // items: [{ item_id, item_name, size }]
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "No items provided" });
    }

    try {
      const batch_id = Date.now().toString();
      
      const processRequests = db.transaction((requestItems) => {
        for (const itemRequest of requestItems) {
          const item = db.prepare(`SELECT * FROM inventory WHERE id = ?`).get(itemRequest.item_id) as any;
          if (!item) throw new Error(`Item ${itemRequest.item_name} not found`);

          let stock = 0;
          if (item.has_sizes) {
            if (!itemRequest.size) throw new Error(`Size is required for ${itemRequest.item_name}`);
            stock = item[itemRequest.size.toLowerCase()];
          } else {
            stock = item.quantity;
          }
          
          if (stock <= 0) {
            throw new Error(`Out of stock: ${itemRequest.item_name}${itemRequest.size ? ` (${itemRequest.size})` : ''}`);
          }

          db.prepare(`
            INSERT INTO requests (item_id, item_name, size, requester_name)
            VALUES (?, ?, ?, ?)
          `).run(itemRequest.item_id, itemRequest.item_name, itemRequest.size || null, requester_name);
        }
        return true;
      });

      processRequests(items);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.patch("/api/requests/:id", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const request = db.prepare("SELECT * FROM requests WHERE id = ?").get(id) as any;
    if (!request) return res.status(404).json({ error: "Request not found" });

    if (status === 'approved' && request.status === 'pending') {
      const updateStock = db.transaction(() => {
        const item = db.prepare(`SELECT * FROM inventory WHERE id = ?`).get(request.item_id) as any;
        
        if (item.has_sizes) {
          const sizeCol = request.size.toLowerCase();
          if (item[sizeCol] > 0) {
            db.prepare(`UPDATE inventory SET ${sizeCol} = ${sizeCol} - 1 WHERE id = ?`).run(request.item_id);
            db.prepare("UPDATE requests SET status = ? WHERE id = ?").run('approved', id);
            return true;
          }
        } else {
          if (item.quantity > 0) {
            db.prepare(`UPDATE inventory SET quantity = quantity - 1 WHERE id = ?`).run(request.item_id);
            db.prepare("UPDATE requests SET status = ? WHERE id = ?").run('approved', id);
            return true;
          }
        }
        return false;
      });

      if (updateStock()) {
        res.json({ success: true });
      } else {
        res.status(400).json({ error: "Insufficient stock at time of approval" });
      }
    } else {
      db.prepare("UPDATE requests SET status = ? WHERE id = ?").run(status, id);
      res.json({ success: true });
    }
  });

  app.get("/api/presets", (req, res) => {
    const presets = db.prepare("SELECT * FROM presets").all();
    res.json(presets);
  });

  app.post("/api/presets", (req, res) => {
    const { name, items } = req.body;
    if (!name || !items) return res.status(400).json({ error: "Name and items are required" });
    const info = db.prepare("INSERT INTO presets (name, items) VALUES (?, ?)").run(name, JSON.stringify(items));
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/presets/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM presets WHERE id = ?").run(id);
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
