const crypto = require("crypto");
if (!globalThis.crypto) {
    globalThis.crypto = crypto;
}
const path = require("path");
const fs = require("fs");
const envPath = path.join(__dirname, ".env");
if (!process.env.VERCEL && fs.existsSync(envPath)) {
    require("dotenv").config({ path: envPath });
}
const nodemailer = require("nodemailer");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const Review = require("./models/Review");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Order = require("./models/Order");
const DeliveryBoy = require("./models/DeliveryBoy");
const User = require("./models/User");
const LoginHistory = require("./models/LoginHistory");
const app = express();
app.set("trust proxy", 1);
const Contact = require("./models/Contact");
const Product = require("./models/Product");
const Otp = require("./models/Otp");
const DEFAULT_SEED_PRODUCTS = [
    {
        name: "Ocean Wave Resin Wall Clock",
        category: "Wall Clocks",
        price: 3499,
        badge: "Best Seller",
        stock: 3,
        stockStatus: "Only few left",
        description: "Handcrafted 14-inch circular wall clock featuring multi-layer deep ocean resin waves with gold Roman numerals and high-torque silent sweep mechanism.",
        specs: [
            "Material: Premium Epoxy Resin & MDF",
            "Diameter: 14 Inches (35 cm)",
            "Movement: Silent Quartz Sweep",
            "Finish: Crystal Clear Mirror Gloss",
            "Accents: Hand-applied 24K Gold Foil"
        ],
        images: ["images/resin_wall_clock.png"]
    },
    {
        name: "Pressed Botanical Resin Coasters Set",
        category: "Coasters",
        price: 1299,
        badge: "Handcrafted",
        stock: 12,
        stockStatus: "In Stock",
        description: "Set of 4 hexagonal crystal-clear resin coasters containing real preserved wildflowers, gold leaf edges, and non-slip protective backing.",
        specs: [
            "Includes: Set of 4 Coasters + Wooden Holder",
            "Heat Resistance: Up to 90°C",
            "Features: Anti-scratch silicone feet",
            "Safe: Non-toxic Food Grade Resin"
        ],
        images: ["images/resin_coasters.png"]
    },
    {
        name: "Emerald & Gold Leaf Resin Wash Basin",
        category: "Wash Basins",
        price: 14999,
        badge: "Luxury Edition",
        stock: 2,
        stockStatus: "Only 2 left",
        description: "Luxury designer countertop wash basin cast from deep emerald green liquid resin with floating gold flakes and scratch-resistant glaze.",
        specs: [
            "Dimensions: 16 x 16 x 5.5 inches",
            "Finish: Stain & UV Scratch Resistant",
            "Drainage: Standard Pop-up Drain Compatible",
            "Warranty: 5 Years Surface Coating"
        ],
        images: ["images/resin_wash_basin.png"]
    },
    {
        name: "Custom Initial Floral Resin Keychain",
        category: "Keychains",
        price: 399,
        badge: "Popular Gift",
        stock: 15,
        stockStatus: "In Stock",
        description: "Personalized alphabet letter keychain filled with blush pink dried flower petals, gold glitter dust, and heavy-duty gold alloy ring.",
        specs: [
            "Height: 4 cm (Letter height)",
            "Hardware: Gold Plated Keyring + Clip",
            "Customization: Any A-Z Initial Available",
            "Durability: Non-yellowing Crystal Resin"
        ],
        images: ["images/resin_keychain.png"]
    },
    {
        name: "Gold Foil & Sapphire Desk Nameplate",
        category: "Nameplates",
        price: 2199,
        badge: "Custom Made",
        stock: 4,
        stockStatus: "Only few left",
        description: "Premium executive desk nameplate with deep sapphire resin waves, custom laser-etched gold acrylic lettering, and solid mahogany base.",
        specs: [
            "Dimensions: 10 x 3 x 2.5 inches",
            "Base: Solid Teak / Mahogany Wood",
            "Text: Custom 3D Acrylic Engraving",
            "Finish: High Polish Gloss Resin"
        ],
        images: ["images/resin_nameplate.png"]
    },
    {
        name: "Celestial Turquoise Geode Resin Art",
        category: "Custom Gifts",
        price: 4999,
        badge: "Featured Art",
        stock: 3,
        stockStatus: "Only few left",
        description: "3D textured geode wall art piece featuring real quartz crystals, turquoise metallic resin poured layers, and polished gold metallic veining.",
        specs: [
            "Size: 18 x 24 Inches Canvas",
            "Materials: Quartz Crystals, Glitter & Resin",
            "Hanging: Pre-installed Heavy-Duty Hooks",
            "Authenticity: Hand-signed by Artist"
        ],
        images: ["images/resin-bg.jpg"]
    }
];

async function seedDefaultProducts() {
    try {
        const count = await Product.countDocuments();
        if (count === 0) {
            await Product.insertMany(DEFAULT_SEED_PRODUCTS);
            console.log("Seeded default products into MongoDB");
        }
    } catch (err) {
        console.error("Product seed error:", err.message);
    }
}

const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

let dbLastError = null;
const IS_SERVERLESS_OR_PROD = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");

if (!global.__nivaMongoCache) {
    global.__nivaMongoCache = { promise: null, seeded: false };
}

async function ensureDbConnected() {
    if (mongoose.connection.readyState === 1) {
        return true;
    }

    if (global.__nivaMongoCache.promise) {
        return global.__nivaMongoCache.promise;
    }

    const primaryUri = process.env.MONGO_URI;
    const localUri = process.env.LOCAL_MONGO_URI || "mongodb://127.0.0.1:27017/nivaaura";

    if (!primaryUri && IS_SERVERLESS_OR_PROD) {
        dbLastError = "MONGO_URI environment variable is not set";
        console.error("Database Error:", dbLastError);
        return false;
    }

    const tryConnect = async (uri, timeoutMs) => {
        await mongoose.connect(uri, {
            dbName: "nivaaura",
            serverSelectionTimeoutMS: timeoutMs
        });
    };

    global.__nivaMongoCache.promise = (async () => {
        try {
            await tryConnect(primaryUri || localUri, 8000);
            dbLastError = null;
            console.log("MongoDB Connected:", mongoose.connection.name);
            if (!global.__nivaMongoCache.seeded) {
                global.__nivaMongoCache.seeded = true;
                await seedDefaultProducts();
            }
            return true;
        } catch (err) {
            dbLastError = err.message;
            console.error("Primary MongoDB Connection Error:", err.message);
            if (!IS_SERVERLESS_OR_PROD && primaryUri && primaryUri !== localUri) {
                try {
                    console.warn("Attempting local MongoDB fallback at mongodb://127.0.0.1:27017/nivaaura ...");
                    await tryConnect(localUri, 3000);
                    dbLastError = null;
                    console.log("MongoDB Connected (local):", mongoose.connection.name);
                    if (!global.__nivaMongoCache.seeded) {
                        global.__nivaMongoCache.seeded = true;
                        await seedDefaultProducts();
                    }
                    return true;
                } catch (localErr) {
                    dbLastError = `${err.message}; local fallback failed: ${localErr.message}`;
                    console.error("Local MongoDB Connection Error:", localErr.message);
                }
            }
            return false;
        } finally {
            global.__nivaMongoCache.promise = null;
        }
    })();

    return global.__nivaMongoCache.promise;
}

if (!process.env.VERCEL && require.main === module) {
    ensureDbConnected();
}

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});
if (process.env.EMAIL_USER && process.env.EMAIL_PASS && !process.env.RESEND_API_KEY && !process.env.BREVO_API_KEY) {
    transporter.verify((error) => {
        if (error) {
            console.error("SMTP Error:", error.message);
        } else {
            console.log("SMTP Server Ready");
        }
    });
}

function getEmailProvider() {
    if (process.env.RESEND_API_KEY) return "resend";
    if (process.env.BREVO_API_KEY) return "brevo";
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) return "smtp";
    return null;
}

async function sendEmail(to, subject, text) {
    const provider = getEmailProvider();
    if (!provider) {
        throw new Error("Email service is not configured");
    }

    if (provider === "resend") {
        const fromAddress = process.env.EMAIL_FROM || "Niva Aura Studio <onboarding@resend.dev>";
        const resp = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ from: fromAddress, to: [to], subject, text })
        });
        if (!resp.ok) {
            const errData = await resp.json().catch(() => ({}));
            throw new Error(errData.message || `Resend API error (${resp.status})`);
        }
        return;
    }

    if (provider === "brevo") {
        const senderEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;
        if (!senderEmail) throw new Error("EMAIL_FROM or EMAIL_USER is required for Brevo");
        const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": process.env.BREVO_API_KEY,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                sender: { name: "Niva Aura Resin Studio", email: senderEmail },
                to: [{ email: to }],
                subject,
                textContent: text
            })
        });
        if (!resp.ok) {
            const errData = await resp.json().catch(() => ({}));
            throw new Error(errData.message || `Brevo API error (${resp.status})`);
        }
        return;
    }

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        text
    });
}
const RUNTIME_FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString("hex");
if (!process.env.JWT_SECRET) {
    console.warn("WARNING: JWT_SECRET is not set; using ephemeral runtime secret.");
}
function getJwtSecret() {
    return process.env.JWT_SECRET || RUNTIME_FALLBACK_JWT_SECRET;
}

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "vatsal";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Vatsal@210";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_TTL_MS = 10 * 60 * 1000;

function isNonEmptyString(val) {
    return typeof val === "string" && val.trim().length > 0;
}

function normalizeEmail(val) {
    return typeof val === "string" ? val.trim().toLowerCase() : "";
}

function isValidEmail(val) {
    return EMAIL_REGEX.test(normalizeEmail(val));
}

function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function saveOtpEntry(emailKey, code) {
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    await Otp.findOneAndUpdate(
        { email: emailKey },
        { code: String(code), expiresAt },
        { upsert: true, returnDocument: "after" }
    );
}

async function verifyOtpEntry(emailKey, otp) {
    const entry = await Otp.findOne({ email: emailKey });
    if (!entry) return false;
    if (Date.now() > new Date(entry.expiresAt).getTime()) {
        await Otp.deleteOne({ _id: entry._id });
        return false;
    }
    if (String(entry.code) !== String(otp).trim()) return false;
    await Otp.deleteOne({ _id: entry._id });
    return true;
}

const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));
app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.length === 0) return callback(null, true);
        try {
            const hostname = new URL(origin).hostname;
            if (allowedOrigins.includes(origin) || /\.vercel\.app$/i.test(hostname)) {
                return callback(null, true);
            }
        } catch (_) {}
        return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true
}));
app.use(express.json({ limit: "4mb" }));

const IS_VERCEL = Boolean(process.env.VERCEL);
const uploadDir = path.join("/tmp", "uploads");
if (!IS_VERCEL) {
    try {
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        app.use("/uploads", express.static(uploadDir));
    } catch (e) {
        console.warn("Could not initialize local /tmp/uploads:", e.message);
    }
}

// Serve frontend static files BEFORE API rate limiter so browsing pages never triggers 429
const frontendDir = path.join(__dirname, "../frontend");
if (!IS_VERCEL && fs.existsSync(frontendDir)) {
    app.use(express.static(frontendDir));
    app.get("/", (req, res) => {
        res.sendFile(path.join(frontendDir, "index.html"));
    });
}

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    validate: { trustProxy: false, xForwardedForHeader: false },
    message: { message: "Too many requests, please try again later." }
}));

async function requireDb(req, res, next) {
    const connected = await ensureDbConnected();
    if (!connected || mongoose.connection.readyState !== 1) {
        return res.status(503).json({
            message: "Database connection unavailable. Please check MongoDB configuration."
        });
    }
    next();
}

app.use([
    "/products", "/signup", "/login", "/send-otp", "/verify-otp",
    "/forgot-password", "/reset-password", "/order", "/orders", "/users",
    "/login-history", "/review", "/reviews", "/contact", "/add-product",
    "/delete-product", "/admin/orders", "/admin/order", "/admin/product",
    "/admin/delivery-boys", "/delivery-boy", "/delivery", "/order-track"
], requireDb);

const storage = IS_VERCEL
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: function (req, file, cb) {
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            cb(null, uploadDir);
        },
        filename: function (req, file, cb) {
            cb(null, Date.now() + path.extname(file.originalname));
        }
    });

const upload = multer({
    storage: storage,
    limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB limit (safe under Vercel 4.5 MB payload cap)
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|gif|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error("Only images (jpeg, jpg, png, gif, webp) are allowed!"));
    }
});

// Middleware to verify regular user JWT
const verifyUserToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Access Denied: No Token Provided" });
    }

    try {
        const verified = jwt.verify(token, getJwtSecret());
        req.user = verified;
        next();
    } catch (err) {
        res.status(403).json({ message: "Invalid or Expired Token" });
    }
};

// Middleware to optionally verify user JWT (allows guest checkout)
const optionalUserToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    if (token && token !== "null" && token !== "undefined") {
        try {
            const verified = jwt.verify(token, getJwtSecret());
            req.user = verified;
        } catch (err) {
            // Token expired or invalid - proceed as guest
        }
    }
    next();
};

// Middleware to verify admin JWT
const verifyAdminToken = (req, res, next) => {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];
    
    if (!token) {
        return res.status(401).json({ message: "Access Denied: No Token Provided" });
    }

    try {
        const verified = jwt.verify(token, getJwtSecret());
        if (verified.role !== "admin") {
            return res.status(403).json({ message: "Access Denied: Admins Only" });
        }
        req.user = verified;
        next();
    } catch (err) {
        res.status(403).json({ message: "Invalid or Expired Token" });
    }
};
app.get("/api/health", async (req, res) => {
    await ensureDbConnected();
    const states = ["disconnected", "connected", "connecting", "disconnecting"];
    const readyState = mongoose.connection.readyState;
    let productsCount = null;
    if (readyState === 1) {
        try {
            productsCount = await Product.countDocuments();
        } catch (err) {
            productsCount = null;
        }
    }
    const emailProvider = getEmailProvider();
    res.json({
        status: "ok",
        message: "Niva Aura Resin Art API is running",
        platform: IS_VERCEL ? "vercel" : "node",
        database: {
            connected: readyState === 1,
            state: states[readyState] || "unknown",
            name: mongoose.connection.name || null,
            productsCount,
            error: readyState === 1 ? null : dbLastError
        },
        email: {
            configured: !!emailProvider,
            provider: emailProvider
        }
    });
});

app.post("/upload", verifyAdminToken, (req, res) => {
    upload.single("image")(req, res, function (err) {
        if (err instanceof multer.MulterError) {
            return res.status(400).json({ message: err.message });
        } else if (err) {
            return res.status(400).json({ message: err.message });
        }
        if (!req.file) {
            return res.status(400).json({ message: "No image uploaded" });
        }
        if (IS_VERCEL && req.file.buffer) {
            const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
            return res.json({
                message: "Image processed in serverless memory (ephemeral). Store dataUrl in MongoDB or configure external object storage (Vercel Blob / Cloudinary) for persistent files.",
                filename: Date.now() + path.extname(req.file.originalname),
                persistent: false,
                dataUrl
            });
        }
        res.json({
            message: "Image uploaded successfully (local temporary storage)",
            filename: req.file.filename,
            persistent: false
        });
    });
});
app.post("/signup", async (req, res) => {
    try {
        const { name, lastName, email, password } = req.body || {};
        const cleanEmail = normalizeEmail(email);

        if (!isNonEmptyString(name)) {
            return res.status(400).json({ message: "First name is required" });
        }
        if (!isValidEmail(cleanEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }
        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingUser) {
            return res.status(400).json({ message: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            name: name.trim(),
            lastName: isNonEmptyString(lastName) ? lastName.trim() : "",
            email: cleanEmail,
            password: hashedPassword
        });

        await user.save();

        res.status(201).json({ message: "Account Created Successfully" });
    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(400).json({ message: "Email already registered" });
        }
        console.error("Signup Error:", error.message);
        res.status(500).json({ message: "Failed to create account" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail = normalizeEmail(email);

        if (!isValidEmail(cleanEmail) || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Valid email and password are required" });
        }

        const user = await User.findOne({ email: cleanEmail });
        if (!user) {
            return res.status(400).json({ message: "User Not Found" });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ message: "Wrong Password" });
        }

        await LoginHistory.create({ email: user.email });

        const token = jwt.sign(
            { id: user._id, email: user.email },
            getJwtSecret(),
            { expiresIn: "7d" }
        );

        res.json({
            message: "Login Successful",
            token,
            name: user.name
        });
    } catch (error) {
        console.error("Login Error:", error.message);
        res.status(500).json({ message: "Login failed" });
    }
});

app.post("/admin/login", (req, res) => {
    const { username, password } = req.body || {};
    if (
        typeof username === "string" &&
        typeof password === "string" &&
        username.trim() === ADMIN_USERNAME &&
        password === ADMIN_PASSWORD
    ) {
        const token = jwt.sign(
            { role: "admin", username: ADMIN_USERNAME },
            getJwtSecret(),
            { expiresIn: "2h" }
        );
        return res.json({ token });
    }
    return res.status(401).json({ message: "Invalid Admin Credentials" });
});

app.post("/send-otp", async (req, res) => {
    try {
        const cleanEmail = normalizeEmail((req.body || {}).email);
        if (!isValidEmail(cleanEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        if (!getEmailProvider()) {
            return res.status(503).json({
                message: "Email OTP service is not configured on the server. Add RESEND_API_KEY, BREVO_API_KEY, or valid SMTP credentials."
            });
        }

        const otp = Math.floor(100000 + Math.random() * 900000);
        await saveOtpEntry(cleanEmail, otp);

        await sendEmail(
            cleanEmail,
            "Niva Aura Email Verification",
            `Your Niva Aura verification OTP is ${otp}. It is valid for 10 minutes.`
        );

        res.json({ message: "OTP Sent Successfully" });
    } catch (error) {
        console.error("Send OTP Error:", error.message);
        res.status(503).json({ message: "Failed to send OTP email: " + error.message });
    }
});

app.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body || {};
        const cleanEmail = normalizeEmail(email);

        if (!isValidEmail(cleanEmail) || !isNonEmptyString(String(otp || "")) || !(await verifyOtpEntry(cleanEmail, otp))) {
            return res.status(400).json({ message: "Invalid or Expired OTP" });
        }

        const resetToken = jwt.sign(
            { email: cleanEmail, type: "password-reset" },
            getJwtSecret(),
            { expiresIn: "10m" }
        );

        res.json({
            message: "OTP Verified Successfully",
            resetToken
        });
    } catch (error) {
        console.error("Verify OTP Error:", error.message);
        res.status(500).json({ message: "Failed to verify OTP" });
    }
});

app.get("/users", verifyAdminToken, async (req, res) => {
    try {
        const users = await User.find().select("-password");
        res.json(users);
    } catch (error) {
        console.error("Get Users Error:", error.message);
        res.status(500).json({ message: "Failed to load users" });
    }
});

app.post("/order", optionalUserToken, async (req, res) => {
    try {
        const body = req.body || {};
        if (!isNonEmptyString(body.customerName) || !isNonEmptyString(body.mobile) || !isNonEmptyString(body.address)) {
            return res.status(400).json({ message: "Customer name, mobile, and delivery address are required" });
        }
        const hasItems = (Array.isArray(body.products) && body.products.length > 0) || isNonEmptyString(body.product);
        if (!hasItems) {
            return res.status(400).json({ message: "Order must include at least one product" });
        }

        const totalAmount = Number(body.totalAmount);
        if (!Number.isFinite(totalAmount) || totalAmount < 0) {
            return res.status(400).json({ message: "Invalid total amount" });
        }

        const safeOrder = {
            orderId: "NA" + Date.now() + Math.floor(Math.random() * 1000),
            userEmail: req.user?.email || normalizeEmail(body.userEmail),
            products: Array.isArray(body.products)
                ? body.products.map((item) => ({
                    product: String(item.product || "").trim(),
                    price: Math.max(0, Number(item.price) || 0),
                    quantity: Math.max(1, Number(item.quantity) || 1),
                    image: typeof item.image === "string" ? item.image : ""
                }))
                : [],
            product: isNonEmptyString(body.product) ? body.product.trim() : "",
            price: Math.max(0, Number(body.price) || totalAmount),
            quantity: Math.max(1, Number(body.quantity) || 1),
            totalAmount,
            couponCode: isNonEmptyString(body.couponCode) ? body.couponCode.trim().toUpperCase() : "",
            couponDiscount: Math.max(0, Number(body.couponDiscount) || 0),
            deliveryCharge: Math.max(0, Number(body.deliveryCharge) || 0),
            customerName: body.customerName.trim(),
            mobile: body.mobile.trim(),
            address: body.address.trim(),
            city: isNonEmptyString(body.city) ? body.city.trim() : "",
            pincode: isNonEmptyString(body.pincode) ? body.pincode.trim() : "",
            state: isNonEmptyString(body.state) ? body.state.trim() : "",
            landmark: isNonEmptyString(body.landmark) ? body.landmark.trim() : "",
            paymentMethod: isNonEmptyString(body.paymentMethod) ? body.paymentMethod.trim() : "Cash On Delivery",
            paymentStatus: "Pending",
            status: body.paymentMethod === "Cash On Delivery" ? "Pending" : "Confirmed",
            trackingHistory: [{
                status: body.paymentMethod === "Cash On Delivery" ? "Pending" : "Confirmed",
                message: "Order placed",
                timestamp: new Date(),
                updatedBy: "Customer"
            }]
        };

        const order = new Order(safeOrder);
        await order.save();
        res.status(201).json({
            message: "Order Saved",
            orderId: order.orderId,
            _id: order._id
        });
    } catch (error) {
        console.error("Order Error:", error.message);
        res.status(500).json({ message: error.message || "Order failed" });
    }
});

/* =========================
   Coupon Validation
========================= */
const COUPONS = {
    "NIVA10":  { discount: 10, type: "percent", label: "10% off on all orders" },
    "NIVA50":  { discount: 50, type: "flat",    label: "Flat ₹50 off" },
    "RESIN15": { discount: 15, type: "percent", label: "15% off on resin art" },
    "FIRST100":{ discount: 100, type: "flat",   label: "₹100 off your first order" }
};

app.post("/validate-coupon", verifyUserToken, (req, res) => {
    const { code, cartTotal } = req.body || {};
    const totalNum = Number(cartTotal);
    const cleanCode = typeof code === "string" ? code.trim().toUpperCase() : "";
    const coupon = COUPONS[cleanCode];
    if (!coupon) {
        return res.status(400).json({ message: "Invalid coupon code" });
    }
    if (!Number.isFinite(totalNum) || totalNum < 0) {
        return res.status(400).json({ message: "Invalid cart total" });
    }
    let discountAmount = 0;
    if (coupon.type === "percent") {
        discountAmount = Math.round((totalNum * coupon.discount) / 100);
    } else {
        discountAmount = coupon.discount;
    }
    discountAmount = Math.min(discountAmount, totalNum);
    res.json({
        valid: true,
        code: cleanCode,
        discountAmount,
        label: coupon.label
    });
});

app.get("/coupons", verifyUserToken, (req, res) => {
    const list = Object.entries(COUPONS).map(([code, data]) => ({
        code,
        label: data.label,
        type: data.type,
        discount: data.discount
    }));
    res.json(list);
});

/* =========================
   Razorpay – Payment Gateway Skeleton
   (Install razorpay package and add RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET to .env to activate)
========================= */
app.post("/razorpay/create-order", verifyUserToken, async (req, res) => {
    // Placeholder: Replace with real Razorpay integration
    // const Razorpay = require('razorpay');
    // const rzp = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    // const options = { amount: req.body.amount * 100, currency: 'INR', receipt: 'receipt_' + Date.now() };
    // const order = await rzp.orders.create(options);
    res.json({ message: "Razorpay not yet configured. Use COD or UPI for now.", configured: false });
});

app.post("/razorpay/verify", verifyUserToken, async (req, res) => {
    // Placeholder: server-side HMAC signature verification goes here
    // const crypto = require('crypto');
    // const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    // const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    // hmac.update(razorpay_order_id + '|' + razorpay_payment_id);
    // const digest = hmac.digest('hex');
    // if (digest !== razorpay_signature) return res.status(400).json({ message: 'Payment verification failed' });
    // await Order.updateOne({ orderId }, { paymentStatus: 'Paid', razorpayPaymentId: razorpay_payment_id });
    res.json({ message: "Razorpay not yet configured.", verified: false });
});

app.post("/reset-password", async (req, res) => {
    try {
        const { email, otp, resetToken, newPassword } = req.body || {};
        let targetEmail = normalizeEmail(email);

        if (resetToken) {
            try {
                const decoded = jwt.verify(resetToken, getJwtSecret());
                if (decoded.type !== "password-reset") {
                    return res.status(400).json({ message: "Invalid Reset Token Type" });
                }
                targetEmail = normalizeEmail(decoded.email);
            } catch (err) {
                return res.status(400).json({ message: "Invalid or Expired Reset Token" });
            }
        } else {
            if (!isValidEmail(targetEmail) || !isNonEmptyString(String(otp || "")) || !(await verifyOtpEntry(targetEmail, otp))) {
                return res.status(400).json({ message: "Invalid or Expired OTP" });
            }
        }

        if (typeof newPassword !== "string" || newPassword.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        const result = await User.updateOne(
            { email: targetEmail },
            { password: hashedPassword }
        );
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ message: "Password Updated Successfully" });
    } catch (error) {
        console.error("Reset Password Error:", error.message);
        res.status(500).json({ message: "Failed to reset password" });
    }
});

app.post("/forgot-password", async (req, res) => {
    try {
        const cleanEmail = normalizeEmail((req.body || {}).email);
        if (!isValidEmail(cleanEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        const user = await User.findOne({ email: cleanEmail });
        if (!user) {
            return res.status(400).json({ message: "Email Not Found" });
        }

        if (!getEmailProvider()) {
            return res.status(503).json({
                message: "Email OTP service is not configured on the server. Add RESEND_API_KEY, BREVO_API_KEY, or valid SMTP credentials."
            });
        }

        const otp = Math.floor(100000 + Math.random() * 900000);
        await saveOtpEntry(cleanEmail, otp);

        await sendEmail(
            cleanEmail,
            "Password Reset OTP",
            `Your Niva Aura password reset OTP is ${otp}. It is valid for 10 minutes.`
        );

        res.json({ message: "OTP Sent Successfully" });
    } catch (error) {
        console.error("Forgot Password Error:", error.message);
        res.status(503).json({ message: "Failed to send OTP email: " + error.message });
    }
});

app.get("/orders/:email", verifyUserToken, async (req, res) => {
    const paramEmail = normalizeEmail(req.params.email);
    if (req.user.role !== "admin" && normalizeEmail(req.user.email) !== paramEmail) {
        return res.status(403).json({ message: "Access Denied: Unauthorized Order Access" });
    }

    try {
        const orders = await Order.find({ userEmail: paramEmail }).sort({ date: -1 });
        res.json(orders);
    } catch (error) {
        console.error("Get Orders Error:", error.message);
        res.status(500).json({ message: "Failed to fetch orders" });
    }
});

app.get("/login-history", verifyAdminToken, async (req, res) => {
    try {
        const history = await LoginHistory.find().sort({ loginTime: -1 }).limit(100);
        res.json(history);
    } catch (error) {
        console.error("Login History Error:", error.message);
        res.status(500).json({ message: "Failed to load login history" });
    }
});

app.post("/review", verifyUserToken, async (req, res) => {
    try {
        const { product, user, rating, review } = req.body || {};
        const numRating = Number(rating);
        if (!isNonEmptyString(product) || !isNonEmptyString(review) || !Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
            return res.status(400).json({ message: "Product, rating (1-5), and review text are required" });
        }
        const doc = new Review({
            product: product.trim(),
            user: isNonEmptyString(user) ? user.trim() : (req.user.email || "Verified Buyer"),
            rating: numRating,
            review: review.trim()
        });
        await doc.save();
        res.status(201).json({ message: "Review Added Successfully", review: doc });
    } catch (error) {
        console.error("Review Error:", error.message);
        res.status(500).json({ message: "Failed to save review" });
    }
});

app.get("/reviews", async (req, res) => {
    try {
        const reviews = await Review.find().sort({ createdAt: -1 }).limit(20);
        res.json(reviews);
    } catch (error) {
        console.error("Get All Reviews Error:", error.message);
        res.status(500).json({ message: "Failed to fetch reviews" });
    }
});

app.get("/reviews/:product", async (req, res) => {
    try {
        const reviews = await Review.find({ product: String(req.params.product || "") }).sort({ createdAt: -1 });
        res.json(reviews);
    } catch (error) {
        console.error("Get Reviews Error:", error.message);
        res.status(500).json({ message: "Failed to fetch reviews" });
    }
});

app.post("/contact", async (req, res) => {
    try {
        const { name, email, message } = req.body || {};
        const cleanEmail = normalizeEmail(email);
        if (!isNonEmptyString(name) || !isValidEmail(cleanEmail) || !isNonEmptyString(message)) {
            return res.status(400).json({ message: "Valid name, email, and message are required" });
        }
        const contact = new Contact({
            name: name.trim(),
            email: cleanEmail,
            message: message.trim()
        });
        await contact.save();
        res.status(201).json({ message: "Message Sent Successfully" });
    } catch (error) {
        console.error("Contact Error:", error.message);
        res.status(500).json({ message: "Failed to send message" });
    }
});

app.post("/add-product", verifyAdminToken, async (req, res) => {
    try {
        const { name, price, category, badge, stock, stockStatus, description, specs, images } = req.body || {};
        const numPrice = Number(price);
        if (!isNonEmptyString(name) || !Number.isFinite(numPrice) || numPrice < 0) {
            return res.status(400).json({ message: "Valid product name and non-negative price are required" });
        }

        const existing = await Product.findOne({ name: name.trim() });
        if (existing) {
            return res.status(400).json({ message: "A product with this name already exists" });
        }

        const numStock = stock !== undefined ? Math.max(0, Number(stock) || 0) : 5;
        const product = new Product({
            name: name.trim(),
            price: numPrice,
            category: isNonEmptyString(category) ? category.trim() : "Resin Art",
            badge: isNonEmptyString(badge) ? badge.trim() : "New Arrival",
            stock: numStock,
            stockStatus: isNonEmptyString(stockStatus) ? stockStatus.trim() : (numStock === 0 ? "Out of Stock" : numStock <= 3 ? "Only few left" : "In Stock"),
            description: isNonEmptyString(description) ? description.trim() : "Handcrafted epoxy resin piece.",
            specs: Array.isArray(specs) ? specs.map(String) : ["Material: Premium Epoxy Resin", "Handmade Studio Piece"],
            images: Array.isArray(images) && images.length > 0 ? images.map(String) : ["images/resin_wall_clock.png"]
        });
        await product.save();
        res.status(201).json({ message: "Product Added Successfully", product });
    } catch (error) {
        console.error("Add Product Error:", error.message);
        res.status(500).json({ message: "Failed to add product" });
    }
});

app.get("/products", async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        console.error("Get Products Error:", error.message);
        res.status(500).json({ message: "Failed to load products" });
    }
});

app.delete("/delete-product/:id", verifyAdminToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }
        const deleted = await Product.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.json({ message: "Product Deleted Successfully" });
    } catch (error) {
        console.error("Delete Product Error:", error.message);
        res.status(500).json({ message: "Failed to delete product" });
    }
});

app.patch("/admin/product/:id/stock", verifyAdminToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid product ID" });
        }
        const { stock, stockStatus } = req.body || {};
        const update = {};
        if (stock !== undefined) {
            const numStock = Number(stock);
            if (!Number.isFinite(numStock) || numStock < 0) {
                return res.status(400).json({ message: "Invalid stock quantity" });
            }
            update.stock = numStock;
        }
        if (isNonEmptyString(stockStatus)) {
            update.stockStatus = stockStatus.trim();
        }
        const updatedProd = await Product.findByIdAndUpdate(req.params.id, update, { returnDocument: "after" });
        if (!updatedProd) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.json({ message: "Stock updated successfully", product: updatedProd });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Admin: All Orders (with filters)
========================= */
app.get("/admin/orders", verifyAdminToken, async (req, res) => {
    try {
        const { status, search } = req.query;
        const query = {};
        if (typeof status === "string" && status && status !== "All") {
            query.status = status;
        }
        if (typeof search === "string" && search.trim()) {
            const safePattern = escapeRegex(search.trim());
            query.$or = [
                { orderId: { $regex: safePattern, $options: "i" } },
                { userEmail: { $regex: safePattern, $options: "i" } },
                { customerName: { $regex: safePattern, $options: "i" } },
                { product: { $regex: safePattern, $options: "i" } }
            ];
        }
        const orders = await Order.find(query).sort({ date: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Admin: Update Order Status
========================= */
app.patch("/admin/order/:id/status", verifyAdminToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }
        const { status, message, updatedBy } = req.body || {};
        const allowedStatuses = ["Pending","Confirmed","Processing","Packed","Shipped","Out for Delivery","Delivered","Cancelled","Returned"];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }
        const trackingEntry = {
            status,
            message: isNonEmptyString(message) ? message.trim() : `Order ${status}`,
            timestamp: new Date(),
            updatedBy: isNonEmptyString(updatedBy) ? updatedBy.trim() : "Admin"
        };
        let otp = undefined;
        if (status === "Out for Delivery") {
            otp = Math.floor(1000 + Math.random() * 9000).toString();
        }
        const update = {
            status,
            $push: { trackingHistory: trackingEntry }
        };
        if (status === "Delivered") update.paymentStatus = "Paid";
        if (otp) update.deliveryOTP = otp;
        const order = await Order.findByIdAndUpdate(req.params.id, update, { returnDocument: "after" });
        if (!order) return res.status(404).json({ message: "Order not found" });
        res.json({ message: "Status updated", order, deliveryOTP: otp });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Admin: Assign Delivery Boy
========================= */
app.patch("/admin/order/:id/assign-delivery", verifyAdminToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }
        const { deliveryBoyId, status, message } = req.body || {};
        if (!mongoose.isValidObjectId(deliveryBoyId)) {
            return res.status(400).json({ message: "Invalid delivery partner ID" });
        }
        const db = await DeliveryBoy.findById(deliveryBoyId);
        if (!db) return res.status(404).json({ message: "Delivery boy not found" });
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        const orderStatus = status || "Out for Delivery";
        const vehicleDesc = db.vehicleType ? ` [${db.vehicleType}${db.vehicleNumber ? " - " + db.vehicleNumber : ""}]` : "";
        const order = await Order.findByIdAndUpdate(req.params.id, {
            deliveryBoyId: db._id,
            deliveryBoyName: db.name,
            deliveryBoyMobile: db.mobile,
            deliveryOTP: otp,
            status: orderStatus,
            $push: { trackingHistory: {
                status: orderStatus,
                message: isNonEmptyString(message) ? message.trim() : `Order picked up & assigned to ${db.name} (${db.mobile})${vehicleDesc}`,
                updatedBy: "Admin"
            } }
        }, { returnDocument: "after" });
        if (!order) return res.status(404).json({ message: "Order not found" });
        res.json({ message: `Order assigned to ${db.name}`, deliveryOTP: otp, order });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Delivery Boy: Register (Admin only)
========================= */
app.post("/delivery-boy/register", verifyAdminToken, async (req, res) => {
    try {
        const { name, mobile, email, password, vehicleType, vehicleNumber } = req.body || {};
        const cleanEmail = normalizeEmail(email);
        const cleanMobile = typeof mobile === "string" ? mobile.trim() : "";
        if (!isNonEmptyString(name) || !cleanMobile || !isValidEmail(cleanEmail) || typeof password !== "string" || password.length < 6) {
            return res.status(400).json({ message: "Valid name, mobile, email, and password (min 6 chars) are required" });
        }
        const exists = await DeliveryBoy.findOne({ $or: [{ email: cleanEmail }, { mobile: cleanMobile }] });
        if (exists) return res.status(400).json({ message: "Delivery boy with this email/mobile already exists" });
        const hashed = await bcrypt.hash(password, 10);
        const db = new DeliveryBoy({
            name: name.trim(),
            mobile: cleanMobile,
            email: cleanEmail,
            password: hashed,
            vehicleType: isNonEmptyString(vehicleType) ? vehicleType : "Bike",
            vehicleNumber: isNonEmptyString(vehicleNumber) ? vehicleNumber.trim() : ""
        });
        await db.save();
        res.status(201).json({ message: "Delivery boy registered", id: db._id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Delivery Boy: Login
========================= */
app.post("/delivery-boy/login", async (req, res) => {
    try {
        const { mobile, password } = req.body || {};
        if (!isNonEmptyString(mobile) || typeof password !== "string" || !password) {
            return res.status(400).json({ message: "Mobile and password are required" });
        }
        const db = await DeliveryBoy.findOne({ mobile: mobile.trim() });
        if (!db) return res.status(400).json({ message: "Delivery partner not found" });
        const valid = await bcrypt.compare(password, db.password);
        if (!valid) return res.status(400).json({ message: "Wrong password" });
        const token = jwt.sign(
            { id: db._id, name: db.name, mobile: db.mobile, role: "delivery" },
            getJwtSecret(),
            { expiresIn: "7d" }
        );
        res.json({ message: "Login successful", token, name: db.name, id: db._id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Delivery Boy Token Middleware
========================= */
const verifyDeliveryToken = (req, res, next) => {
    const token = (req.headers["authorization"] || "").split(" ")[1];
    if (!token) return res.status(401).json({ message: "No token" });
    try {
        const decoded = jwt.verify(token, getJwtSecret());
        if (decoded.role !== "delivery") return res.status(403).json({ message: "Not a delivery account" });
        req.delivery = decoded;
        next();
    } catch {
        res.status(403).json({ message: "Invalid token" });
    }
};

/* =========================
   Delivery Boy: Get Assigned Orders
========================= */
app.get("/delivery/orders", verifyDeliveryToken, async (req, res) => {
    try {
        const orders = await Order.find({
            deliveryBoyId: req.delivery.id,
            status: { $in: ["Out for Delivery", "Delivered"] }
        }).sort({ date: -1 });
        res.json(orders);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Delivery Boy: Confirm Delivery via OTP
========================= */
app.post("/delivery/confirm/:orderId", verifyDeliveryToken, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.orderId)) {
            return res.status(400).json({ message: "Invalid order ID" });
        }
        const otp = String((req.body || {}).otp || "").trim();
        if (!otp) return res.status(400).json({ message: "OTP is required" });
        const order = await Order.findOne({ _id: req.params.orderId, deliveryBoyId: req.delivery.id });
        if (!order) return res.status(404).json({ message: "Order not found or not assigned to you" });
        if (order.deliveryOTPVerified) return res.status(400).json({ message: "Already delivered" });
        if (order.deliveryOTP !== otp) return res.status(400).json({ message: "Invalid OTP. Ask customer for 4-digit delivery OTP." });
        order.status = "Delivered";
        order.paymentStatus = "Paid";
        order.deliveryOTPVerified = true;
        order.trackingHistory.push({ status: "Delivered", message: "Delivered to customer. OTP verified.", updatedBy: req.delivery.name });
        await order.save();
        await DeliveryBoy.findByIdAndUpdate(req.delivery.id, { $inc: { totalDeliveries: 1 } });
        res.json({ message: "Delivery confirmed!", order });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Admin: List Delivery Boys
========================= */
app.get("/admin/delivery-boys", verifyAdminToken, async (req, res) => {
    try {
        const boys = await DeliveryBoy.find().select("-password");
        res.json(boys);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Customer: Order Tracking by orderId
========================= */
app.get("/order-track/:orderId", async (req, res) => {
    try {
        const query = {
            $or: [
                { orderId: req.params.orderId },
                ...(mongoose.isValidObjectId(req.params.orderId) ? [{ _id: req.params.orderId }] : [])
            ]
        };
        const order = await Order.findOne(query).select(
            "orderId status trackingHistory products product price quantity totalAmount customerName address city state pincode paymentMethod paymentStatus deliveryBoyName deliveryBoyMobile deliveryOTP deliveryOTPVerified estimatedDelivery date"
        );
        if (!order) return res.status(404).json({ message: "Order not found" });
        res.json(order);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* =========================
   Global Error Handler
========================= */
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({ message: "Invalid JSON payload" });
    }
    console.error("Unhandled Error:", err.message);
    res.status(500).json({ message: "Internal server error" });
});

/* =========================
   Start Server
========================= */

const PORT = process.env.PORT || 5000;
if (require.main === module) {
    ensureDbConnected();
    app.listen(PORT, () => {
        console.log(
            `Server running on port ${PORT}`
        );
    });
}

app.ensureDbConnected = ensureDbConnected;
module.exports = app;