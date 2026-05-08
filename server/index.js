require("dotenv").config();
const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const session = require("express-session");

const app = express();

// ==========================================
// ১. Middleware
// ==========================================
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());
app.use(session({ secret: "ankon_canvas_hub_secure_key", resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());


// ==========================================
// ২. MySQL Connection + Table Setup
// ==========================================
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Ankon25",
  database: "ankon_db",
});

db.connect((err) => {
  if (err) { console.error("❌ MySQL Error:", err.message); return; }
  console.log("✅ ankon_db কানেক্ট হয়েছে!");

  // Photos table
  db.query(`
    CREATE TABLE IF NOT EXISTS Photos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255),
      imageUrl TEXT,
      user_email VARCHAR(255),
      artist_name VARCHAR(255),
      artist_pic TEXT,
      device_name VARCHAR(100),
      category VARCHAR(100) DEFAULT 'General',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error("Photos table error:", err.message);
    else {
      console.log("✅ Photos table ready!");
      // category column না থাকলে add করো
      db.query("ALTER TABLE Photos ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'General'", () => {});
    }
  });

  // Likes table
  db.query(`
    CREATE TABLE IF NOT EXISTS Likes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      photo_id INT,
      user_email VARCHAR(255),
      UNIQUE KEY unique_like (photo_id, user_email)
    )
  `, (err) => {
    if (err) console.error("Likes table error:", err.message);
    else console.log("✅ Likes table ready!");
  });

  // ✅ Comments table (নতুন)
  db.query(`
    CREATE TABLE IF NOT EXISTS Comments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      photo_id INT NOT NULL,
      user_name VARCHAR(255),
      comment_text TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (photo_id) REFERENCES Photos(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.error("Comments table error:", err.message);
    else console.log("✅ Comments table ready!");
  });
});


// ==========================================
// ৩. Google Auth
// ==========================================
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "http://localhost:5000/auth/google/callback"
  }, (accessToken, refreshToken, profile, done) => done(null, profile)));
} else {
  console.log("⚠️ Google credentials missing in .env!");
}

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));


// ==========================================
// ৪. Cloudinary
// ==========================================
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: { folder: "canvas_hub", allowed_formats: ["jpg", "png", "jpeg", "webp"] },
});
const upload = multer({ storage });


// ==========================================
// ৫. Auth Routes
// ==========================================
app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

app.get("/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  (req, res) => {
    const userData = encodeURIComponent(JSON.stringify({
      displayName: req.user.displayName,
      email: req.user.emails[0].value,
      picture: req.user.photos[0].value,
    }));
    res.redirect(`http://localhost:3000?user=${userData}`);
  }
);


// ==========================================
// ৬. GET Photos — comments সহ
// ==========================================
app.get("/get-photos", (req, res) => {
  const photoSql = `
    SELECT 
      p.*,
      (SELECT COUNT(*) FROM Likes WHERE photo_id = p.id) as likesCount
    FROM Photos p 
    ORDER BY p.id DESC
  `;

  db.query(photoSql, (err, photos) => {
    if (err) { console.error("❌ Fetch error:", err.message); return res.status(500).json(err); }

    if (photos.length === 0) return res.json([]);

    // প্রতিটি photo এর comments load করো
    const commentSql = "SELECT photo_id, user_name as user, comment_text as text, created_at FROM Comments ORDER BY created_at ASC";
    db.query(commentSql, (err, comments) => {
      if (err) { console.error("❌ Comments fetch error:", err.message); return res.status(500).json(err); }

      // Comments গুলো photo_id দিয়ে group করো
      const commentMap = {};
      comments.forEach((cm) => {
        if (!commentMap[cm.photo_id]) commentMap[cm.photo_id] = [];
        commentMap[cm.photo_id].push({ user: cm.user, text: cm.text });
      });

      // প্রতিটি photo তে comments যোগ করো
      const result = photos.map((p) => ({ ...p, comments: commentMap[p.id] || [] }));
      res.json(result);
    });
  });
});


// ==========================================
// ৭. POST Upload
// ==========================================
app.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) return res.status(400).send("No image uploaded.");

  const { title, user_email, artist_name, artist_pic, device_name, category } = req.body;

  const sql = `
    INSERT INTO Photos (title, imageUrl, user_email, artist_name, artist_pic, device_name, category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(sql, [
    title || "Untitled",
    req.file.path,
    user_email || "",
    artist_name || "Anonymous",
    artist_pic || "",
    device_name || "Unknown",
    category || "General",
  ], (err, result) => {
    if (err) { console.error("❌ Upload error:", err.message); return res.status(500).json(err); }
    console.log(`✅ Uploaded: "${title}" by ${artist_name} [${category}]`);
    res.json({ success: true, imageUrl: req.file.path, id: result.insertId });
  });
});


// ==========================================
// ৮. POST Like (Toggle)
// ==========================================
app.post("/like-photo/:id", (req, res) => {
  const { id } = req.params;
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email required" });

  db.query("SELECT id FROM Likes WHERE photo_id = ? AND user_email = ?", [id, email], (err, rows) => {
    if (err) return res.status(500).json(err);

    if (rows.length > 0) {
      // Unlike
      db.query("DELETE FROM Likes WHERE photo_id = ? AND user_email = ?", [id, email], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ success: true, action: "unliked" });
      });
    } else {
      // Like
      db.query("INSERT INTO Likes (photo_id, user_email) VALUES (?, ?)", [id, email], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ success: true, action: "liked" });
      });
    }
  });
});


// ==========================================
// ৯. ✅ POST Comment
// ==========================================
app.post("/comment-photo/:id", (req, res) => {
  const { id } = req.params;
  const { user, text } = req.body;

  if (!user || !text?.trim()) {
    return res.status(400).json({ error: "User এবং comment text দিন" });
  }

  const sql = "INSERT INTO Comments (photo_id, user_name, comment_text) VALUES (?, ?, ?)";
  db.query(sql, [id, user, text.trim()], (err, result) => {
    if (err) { console.error("❌ Comment error:", err.message); return res.status(500).json(err); }
    console.log(`💬 Comment on photo ${id} by ${user}: "${text}"`);
    res.json({ success: true, id: result.insertId });
  });
});


// ==========================================
// ১০. DELETE Photo (Likes + Comments সহ)
// ==========================================
app.delete("/delete-photo/:id", (req, res) => {
  const { id } = req.params;

  // Comments মুছো আগে
  db.query("DELETE FROM Comments WHERE photo_id = ?", [id], (err) => {
    if (err) { console.error("❌ Comments delete error:", err.message); return res.status(500).json({ error: "Error" }); }

    // Likes মুছো
    db.query("DELETE FROM Likes WHERE photo_id = ?", [id], (err) => {
      if (err) { console.error("❌ Likes delete error:", err.message); return res.status(500).json({ error: "Error" }); }

      // Photo মুছো
      db.query("DELETE FROM Photos WHERE id = ?", [id], (err, result) => {
        if (err) { console.error("❌ Photo delete error:", err.message); return res.status(500).json({ error: "Error" }); }
        if (result.affectedRows === 0) return res.status(404).json({ error: "Photo পাওয়া যায়নি" });

        console.log(`🗑️ Photo ID ${id} deleted.`);
        res.status(200).json({ message: "সফলভাবে ডিলিট হয়েছে", id });
      });
    });
  });
});


// ==========================================
// ১১. Server Start
// ==========================================
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running → http://localhost:${PORT}\n`);
});