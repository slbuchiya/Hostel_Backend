const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 5000;
const DB_FILE = path.join(__dirname, 'data', 'db.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());

// --- 1. UPLOAD FOLDER SETUP ---
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}
app.use('/uploads', express.static('uploads'));

// Database Helper Functions
const readDB = () => {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        return { students: [], mess: {}, complaints: [], gallery: [], notifications: [], banners: [] };
    }
};

const writeDB = (data) => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// --- 2. MULTER CONFIGURATION ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Routes

// 1. Auth
app.post('/api/login', (req, res) => {
    const { username, password, role } = req.body;
    if (username.toLowerCase() === role && password === username) {
        res.json({ success: true, user: { name: username.toUpperCase(), role } });
    } else {
        res.status(401).json({ success: false, message: 'Invalid Credentials' });
    }
});

// ... (ઉપરનો કોડ એમ જ રાખવો)

// ... (ઉપરનો કોડ એમ જ રાખવો)

// --- 2. STUDENTS ROUTE ---
app.get('/api/students', (req, res) => {
    const db = readDB();
    res.json(db.students);
});

app.post('/api/students', (req, res) => {
    const db = readDB();
    const newStudent = { 
        id: Date.now(), 
        ...req.body // બધો ડેટા લઈ લેશે
    };
    db.students.push(newStudent);
    writeDB(db);
    res.json(newStudent);
});

// --- NEW UPDATE ROUTE (આ નવું ઉમેર્યું છે) ---
app.put('/api/students/:id', (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    const index = db.students.findIndex(s => s.id === id);

    if (index !== -1) {
        // જૂના ડેટા સાથે નવો ડેટા મર્જ કરો
        db.students[index] = { ...db.students[index], ...req.body };
        writeDB(db);
        res.json(db.students[index]);
    } else {
        res.status(404).json({ error: "Student not found" });
    }
});

app.delete('/api/students/:id', (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    db.students = db.students.filter(s => s.id !== id);
    writeDB(db);
    res.json({ success: true });
});

// ... (બાકીનો કોડ એમ જ રાખવો)
// 3. Mess
app.get('/api/mess', (req, res) => {
    const db = readDB();
    res.json(db.mess);
});
app.post('/api/mess', (req, res) => {
    const db = readDB();
    const { day, type, value } = req.body;
    if (db.mess) {
        if (!db.mess[day]) db.mess[day] = {};
        db.mess[day][type] = value;
        writeDB(db);
        res.json({ success: true, menu: db.mess });
    } else {
        res.status(400).json({ success: false });
    }
});

// 4. Complaints
app.get('/api/complaints', (req, res) => {
    const db = readDB();
    res.json(db.complaints);
});
app.post('/api/complaints', (req, res) => {
    const db = readDB();
    const newComplaint = { id: Date.now(), status: 'Pending', date: new Date().toISOString().split('T')[0], ...req.body };
    db.complaints.push(newComplaint);
    writeDB(db);
    res.json(newComplaint);
});
app.patch('/api/complaints/:id', (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const idx = db.complaints.findIndex(c => c.id === id);
    if (idx !== -1) {
        db.complaints[idx].status = status;
        writeDB(db);
        res.json({ success: true });
    } else {
        res.status(404).json({ success: false });
    }
});

// --- 5. GALLERY ROUTES (Category Enabled) ---
app.get('/api/gallery', (req, res) => {
    const db = readDB();
    const photos = db.gallery || [];
    res.json(photos.reverse());
});

app.post('/api/gallery', upload.array('photos', 10), (req, res) => {
    try {
        const db = readDB();
        if (!db.gallery) db.gallery = [];

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ error: 'No files uploaded' });
        }

        const newPhotos = req.files.map(file => {
            return {
                id: Date.now() + Math.random(),
                title: req.body.title || "",
                category: req.body.category || "General",
                imageUrl: `http://localhost:${PORT}/uploads/${file.filename}`,
                date: new Date().toISOString()
            };
        });

        db.gallery.push(...newPhotos);
        writeDB(db);
        res.json(newPhotos);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to upload' });
    }
});

app.delete('/api/gallery/:id', (req, res) => {
    const db = readDB();
    const id = parseFloat(req.params.id);
    if (db.gallery) {
        db.gallery = db.gallery.filter(p => p.id !== id);
        writeDB(db);
    }
    res.json({ success: true });
});

// --- 6. BANNER ROUTES ---
app.get('/api/banners', (req, res) => {
    const db = readDB();
    res.json(db.banners || []);
});

app.post('/api/banners', upload.single('banner'), (req, res) => {
    try {
        const db = readDB();
        if (!db.banners) db.banners = [];

        const imageUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
        const newBanner = {
            id: Date.now(),
            imageUrl: imageUrl
        };

        db.banners.push(newBanner);
        writeDB(db);
        res.json(newBanner);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to upload banner' });
    }
});

app.delete('/api/banners/:id', (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    if (db.banners) {
        db.banners = db.banners.filter(b => b.id !== id);
        writeDB(db);
    }
    res.json({ success: true });
});

// --- 7. NOTIFICATION ROUTES ---
app.get('/api/notifications', (req, res) => {
    const db = readDB();
    const notifications = db.notifications || [];
    res.json(notifications.reverse());
});

app.post('/api/notifications', (req, res) => {
    const db = readDB();
    if (!db.notifications) db.notifications = [];

    const newNotice = {
        id: Date.now(),
        text: req.body.text,
        link: req.body.link || "",
        isNew: true,
        date: new Date().toLocaleDateString('en-IN')
    };

    db.notifications.push(newNotice);
    writeDB(db);
    res.json(newNotice);
});

app.delete('/api/notifications/:id', (req, res) => {
    const db = readDB();
    const id = parseInt(req.params.id);
    if (db.notifications) {
        db.notifications = db.notifications.filter(n => n.id !== id);
        writeDB(db);
    }
    res.json({ success: true });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});