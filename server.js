const express = require("express");
const multer = require("multer");
const session = require("express-session");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3001;

// =====================
// HARDCODED USERS
// =====================
const USERS = {
  himali: "himali26@madysolutions",
  laxika: "laxika26@solutionsmady",
};

// =====================
// MIDDLEWARE
// =====================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

app.use(
  session({
    secret: "secret-key",
    resave: false,
    saveUninitialized: true,
  })
);

app.use(express.static("public"));

// =====================
// AUTH MIDDLEWARE
// =====================
function isAuth(req, res, next) {
  if (req.session.user) return next();
  return res.status(401).json({ error: "Unauthorized" });
}

// =====================
// LOGIN ROUTE
// =====================
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (USERS[username] && USERS[username] === password) {
    req.session.user = username;

    // Create user folder if not exists
    const userDir = path.join(__dirname, "uploads", username);
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
    }

    return res.json({ success: true });
  }

  res.status(401).json({ error: "Invalid credentials" });
});

// =====================
// MULTER STORAGE
// =====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(__dirname, "uploads", req.session.user);
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `${timestamp}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// =====================
// UPLOAD ROUTE
// =====================
app.post("/upload", isAuth, upload.single("file"), (req, res) => {
  res.json({ success: true, file: req.file.filename });
});

// =====================
// GET USER FILES
// =====================
app.get("/files", isAuth, (req, res) => {
  const userDir = path.join(__dirname, "uploads", req.session.user);

  fs.readdir(userDir, (err, files) => {
    if (err) return res.json([]);

    res.json(files);
  });
});

// =====================
// LOGOUT
// =====================
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

// =====================
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://localhost:${PORT}`);
});