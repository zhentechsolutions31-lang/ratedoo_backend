import { Router, Request, Response } from "express";
import jwt from "jsonwebtoken";

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || "ratedoo-jwt-secret-change-in-production";

/**
 * POST /api/admin/login
 * Validates email + password against env vars, returns a JWT token.
 */
router.post("/login", (req: Request, res: Response): void => {
  try {
    const { email, password } = req.body;

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      res.status(500).json({ error: "Admin credentials not configured on server." });
      return;
    }

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    if (email !== adminEmail || password !== adminPassword) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    // Generate JWT token valid for 24 hours
    const token = jwt.sign(
      { email, role: "admin" },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      message: "Login successful",
      token,
      expiresIn: 86400, // 24h in seconds
    });
  } catch (error: any) {
    console.error("Error in POST /api/admin/login:", error);
    res.status(500).json({ error: "Login failed." });
  }
});

/**
 * GET /api/admin/verify
 * Verifies a JWT token is still valid.
 */
router.get("/verify", (req: Request, res: Response): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "No token provided.", valid: false });
      return;
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    res.json({ valid: true, user: decoded });
  } catch (error: any) {
    res.status(401).json({ error: "Invalid or expired token.", valid: false });
  }
});

export default router;
