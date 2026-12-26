const app = require("../backend/server");

module.exports = async (req, res) => {
    try {
        if (typeof app.ensureDbConnected === "function") {
            await app.ensureDbConnected();
        }
        return app(req, res);
    } catch (err) {
        console.error("Vercel serverless invocation error:", err);
        if (!res.headersSent) {
            res.status(500).json({ message: "Internal server error" });
        }
    }
};
