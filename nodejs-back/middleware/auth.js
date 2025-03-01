import jwt from "jsonwebtoken";

export default function authMiddleware(allowedRoles = []) {
  return async (req, res, next) => {
    // ✅ Retrieve token from Authorization header 
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

    if (!token) {
      await new Promise(resolve => setTimeout(resolve, 500)); // Enforce a delay
      return res.status(401).json({ message: "No token provided" });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;

      // ✅ Role-based authorization check
      if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
        await new Promise(resolve => setTimeout(resolve, 500)); // Enforce delay for security
        return res.status(403).json({ message: "Access denied. Unauthorized role." });
      }

      return next();
    } catch (err) {
      await new Promise(resolve => setTimeout(resolve, 500)); // Delay on error cases
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({ message: "Token expired" });
      }
      return res.status(401).json({ message: "Invalid token" });
    }
  };
}