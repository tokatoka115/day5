const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

let db;

// データベースの初期化
async function initDb() {
    db = await open({
        filename: path.join(__dirname, 'database.sqlite'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS votes (
            date_label TEXT PRIMARY KEY,
            count INTEGER DEFAULT 0
        )
    `);

    // 初期データの投入（存在しない場合のみ）
    const initialDates = ["5月17日", "5月23日", "5月24日", "5月27日", "5月29日", "5月30日", "5月31日"];
    for (const date of initialDates) {
        await db.run('INSERT OR IGNORE INTO votes (date_label, count) VALUES (?, 0)', date);
    }
}

// 投票データの取得
app.get('/api/votes', async (req, res) => {
    try {
        const rows = await db.all('SELECT * FROM votes');
        const votes = {};
        rows.forEach(row => {
            votes[row.date_label] = row.count;
        });
        res.json(votes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 投票の更新
app.post('/api/vote', async (req, res) => {
    const { date } = req.body;
    try {
        await db.run('UPDATE votes SET count = count + 1 WHERE date_label = ?', date);
        const row = await db.get('SELECT count FROM votes WHERE date_label = ?', date);
        res.json({ date, count: row.count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// データのリセット
app.post('/api/reset', async (req, res) => {
    try {
        await db.run('UPDATE votes SET count = 0');
        res.json({ message: 'Success' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

initDb().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running at http://localhost:${PORT}`);
    });
});
