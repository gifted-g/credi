const jwt = require("jsonwebtoken");
const backofficeUserRepository = require("../repositories/backoffice/BackofficeRepository");
const BackofficeUser = require("../models/Backoffice");
const responseDto = require("../utils/helpers/response_dto");


exports.auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await backofficeUserRepository.findById(decoded.id);
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid token" });
  }
};



exports.checkRights = (requiredRights = []) => {
  return async (req, res, next) => {
    try {
      // 1. Extract Bearer token
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json(responseDto(null, "Missing or invalid authorization header", 401));
      }

      const token = authHeader.split(" ")[1];

      // 2. Verify JWT
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        return res.status(401).json(responseDto(null, "Invalid or expired token", 401, err));
      }
      console.log("??decoded ", decoded);

      // 3. Load user from DB
      const user = await BackofficeUser.findById(decoded.userId);
      if (!user || user.isDeleted) {
        return res.status(401).json(responseDto(null, "User not found or deactivated", 401));
      }

      req.user = user;

      // 4. Rights check
      if (requiredRights.length > 0) {
        const hasAllRights = requiredRights.every((right) => user.rights.includes(right));
        if (!hasAllRights) {
          return res.status(403).json(responseDto(null, "Forbidden: insufficient rights", 403));
        }
      }

      next();
    } catch (err) {
      console.error("checkRights middleware error:", err);
      return res.status(500).json(responseDto(null, "Internal server error", 500, err));
    }
  };
}

