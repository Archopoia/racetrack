import jwt from "jsonwebtoken";

export default async function authMiddleware(req, res, next) {
  // Retrieve the token from cookies or from the Authorization header (as a Bearer token)
  const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

  if (!token) {
    // Enforce a 500ms delay for missing tokens
    await new Promise(resolve => setTimeout(resolve, 500));
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    // Enforce a 500ms delay for error cases as well
    await new Promise(resolve => setTimeout(resolve, 500));
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired" });
    }
    return res.status(401).json({ message: "Invalid token" });
  }
}
