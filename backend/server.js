const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// --- VERİTABANI BAĞLANTISI ---
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Veritabanı bağlantı hatası:', err.message);
    } else {
        console.log('SQLite veritabanına bağlanıldı.');
        initDb();
    }
});

// Tablo oluşturma
function initDb() {
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        note TEXT,
        category TEXT,
        due_date TEXT,
        completed INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) console.error('Tablo oluşturma hatası:', err.message);
    });
}

// --- API ENDPOINTLERİ ---

// 1. Tüm görevleri getir
app.get('/api/tasks', (req, res) => {
    const sql = "SELECT * FROM tasks ORDER BY created_at DESC";
    db.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 2. Yeni görev ekle
app.post('/api/tasks', (req, res) => {
    const { title, note, category, due_date } = req.body;
    
    if (!title) {
        return res.status(400).json({ error: 'Başlık alanı zorunludur.' });
    }

    const sql = 'INSERT INTO tasks (title, note, category, due_date) VALUES (?, ?, ?, ?)';
    const params = [title, note, category, due_date];
    
    db.run(sql, params, function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, ...req.body, completed: 0 });
    });
});

// 3. Görev güncelle (Tam kapsamlı)
app.put('/api/tasks/:id', (req, res) => {
    const { title, note, category, due_date } = req.body;
    const { id } = req.params;

    const sql = 'UPDATE tasks SET title = ?, note = ?, category = ?, due_date = ? WHERE id = ?';
    db.run(sql, [title, note, category, due_date, id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Güncellendi', changes: this.changes });
    });
});

// 4. Görev durumunu değiştir (Toggle)
app.patch('/api/tasks/:id/toggle', (req, res) => {
    const { id } = req.params;
    
    // Önce mevcut durumu al
    db.get('SELECT completed FROM tasks WHERE id = ?', [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: 'Görev bulunamadı' });

        const newStatus = row.completed === 1 ? 0 : 1;
        db.run('UPDATE tasks SET completed = ? WHERE id = ?', [newStatus, id], function(err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id, completed: newStatus });
        });
    });
});

// 5. Görev sil
app.delete('/api/tasks/:id', (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM tasks WHERE id = ?', [id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Silindi', changes: this.changes });
    });
});

// Sunucuyu başlat
app.listen(PORT, () => {
    console.log(`Server çalışıyor: http://localhost:${PORT}`);
});
