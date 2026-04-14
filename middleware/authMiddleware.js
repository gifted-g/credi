// authMiddleware.js - Production-ready authentication and validation middleware

const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const responseDto = require('../utils/helpers/response_dto');

/**
 * Token Configuration
 */
const TOKEN_CONFIG = {
    // Regular JWT tokens
    ACCESS_TOKEN: {
        secret: process.env.JWT_SECRET,
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
        issuer: process.env.JWT_ISSUER || 'agent360',
        audience: process.env.JWT_AUDIENCE || 'agent360-users'
    },
    // Refresh tokens
    REFRESH_TOKEN: {
        secret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
        issuer: process.env.JWT_ISSUER || 'agent360',
        audience: process.env.JWT_AUDIENCE || 'agent360-users'
    },
    // Temporary access tokens (for OTP verification, password reset, etc.)
    TEMP_TOKEN: {
        secret: process.env.JWT_TEMP_SECRET || process.env.JWT_SECRET,
        expiresIn: process.env.JWT_TEMP_EXPIRES_IN || '5m',
        issuer: process.env.JWT_ISSUER || 'agent360',
        audience: process.env.JWT_AUDIENCE || 'agent360-temp'
    },
    CUSTOMER_ACCESS: {
        secret: process.env.JWT_SECRET,
        expiresIn: process.env.CUSTOMER_JWT_EXPIRES_IN || '24h',
        issuer: process.env.JWT_ISSUER || 'agent360',
        audience: process.env.CUSTOMER_JWT_AUDIENCE || 'agent360-customers'
    },
    CUSTOMER_REFRESH: {
        secret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
        expiresIn: process.env.CUSTOMER_JWT_REFRESH_EXPIRES_IN || '30d',
        issuer: process.env.JWT_ISSUER || 'agent360',
        audience: process.env.CUSTOMER_JWT_REFRESH_AUDIENCE || 'agent360-customers-refresh'
    }
};

/**
 * Generate JWT tokens
 */
const generateTokens = {
    /**
     * Generate regular access token
     * @param {Object} payload - User data to encode
     * @param {Object} options - Additional JWT options
     * @returns {string} JWT token
     */
    accessToken: (payload, options = {}) => {
        const tokenPayload = {
            ...payload,
            type: 'access',
            iat: Math.floor(Date.now() / 1000),
            jti: generateJTI() // JWT ID for token tracking
        };

        return jwt.sign(tokenPayload, TOKEN_CONFIG.ACCESS_TOKEN.secret, {
            expiresIn: TOKEN_CONFIG.ACCESS_TOKEN.expiresIn,
            issuer: TOKEN_CONFIG.ACCESS_TOKEN.issuer,
            audience: TOKEN_CONFIG.ACCESS_TOKEN.audience,
            ...options
        });
    },

    /**
     * Generate refresh token
     * @param {Object} payload - User data to encode
     * @param {Object} options - Additional JWT options
     * @returns {string} JWT refresh token
     */
    refreshToken: (payload, options = {}) => {
        const tokenPayload = {
            userId: payload.userId,
            email: payload.email,
            type: 'refresh',
            iat: Math.floor(Date.now() / 1000),
            jti: generateJTI(),
            ...(payload.company ? { company: payload.company } : {})
        };

        return jwt.sign(tokenPayload, TOKEN_CONFIG.REFRESH_TOKEN.secret, {
            expiresIn: TOKEN_CONFIG.REFRESH_TOKEN.expiresIn,
            issuer: TOKEN_CONFIG.REFRESH_TOKEN.issuer,
            audience: TOKEN_CONFIG.REFRESH_TOKEN.audience,
            ...options
        });
    },

    /**
     * Generate temporary token for short-term operations
     * @param {Object} payload - Data to encode
     * @param {string} purpose - Purpose of the temp token (otp, reset, etc.)
     * @param {string} customExpiry - Custom expiry time
     * @returns {string} JWT temporary token
     */
    tempToken: (payload, purpose = 'general', customExpiry = null) => {
        const tokenPayload = {
            ...payload,
            type: 'temp',
            purpose: purpose,
            iat: Math.floor(Date.now() / 1000),
            jti: generateJTI()
        };

        return jwt.sign(tokenPayload, TOKEN_CONFIG.TEMP_TOKEN.secret, {
            expiresIn: customExpiry || TOKEN_CONFIG.TEMP_TOKEN.expiresIn,
            issuer: TOKEN_CONFIG.TEMP_TOKEN.issuer,
            audience: TOKEN_CONFIG.TEMP_TOKEN.audience
        });
    },

    /**
     * Generate both access and refresh tokens
     * @param {Object} payload - User data to encode
     * @returns {Object} Object containing both tokens
     */
    tokenPair: (payload) => {
        return {
            accessToken: generateTokens.accessToken(payload),
            refreshToken: generateTokens.refreshToken(payload),
            tokenType: 'Bearer',
            expiresIn: TOKEN_CONFIG.ACCESS_TOKEN.expiresIn
        };
    },

    customerAccessToken: (payload, options = {}) => {
        const tokenPayload = {
            accountId: payload.accountId,
            company: payload.company,
            phone: payload.phone,
            type: 'access',
            iat: Math.floor(Date.now() / 1000),
            jti: generateJTI()
        };
        return jwt.sign(tokenPayload, TOKEN_CONFIG.CUSTOMER_ACCESS.secret, {
            expiresIn: TOKEN_CONFIG.CUSTOMER_ACCESS.expiresIn,
            issuer: TOKEN_CONFIG.CUSTOMER_ACCESS.issuer,
            audience: TOKEN_CONFIG.CUSTOMER_ACCESS.audience,
            ...options
        });
    },

    customerRefreshToken: (payload, options = {}) => {
        const tokenPayload = {
            accountId: payload.accountId,
            company: payload.company,
            phone: payload.phone,
            type: 'refresh',
            iat: Math.floor(Date.now() / 1000),
            jti: generateJTI()
        };
        return jwt.sign(tokenPayload, TOKEN_CONFIG.CUSTOMER_REFRESH.secret, {
            expiresIn: TOKEN_CONFIG.CUSTOMER_REFRESH.expiresIn,
            issuer: TOKEN_CONFIG.CUSTOMER_REFRESH.issuer,
            audience: TOKEN_CONFIG.CUSTOMER_REFRESH.audience,
            ...options
        });
    },

    customerTokenPair: (payload) => ({
        accessToken: generateTokens.customerAccessToken(payload),
        refreshToken: generateTokens.customerRefreshToken(payload),
        tokenType: 'Bearer',
        expiresIn: TOKEN_CONFIG.CUSTOMER_ACCESS.expiresIn
    })
};

/**
 * Generate unique JWT ID
 * @returns {string} Unique identifier
 */
function generateJTI() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate request body using express-validator
 */
const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const formattedErrors = errors.array().map(error => ({
            field: error.path || error.param,
            message: error.msg,
            value: error.value
        }));

        return res.status(400).json(
            responseDto(
                null,
                'Validation failed',
                400,
                formattedErrors
            )
        );
    }
    next();
};

/**
 * JWT authentication middleware for regular access tokens
 */
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json(
            responseDto(
                null,
                'No token provided, authorization denied',
                401
            )
        );
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json(
            responseDto(
                null,
                'Token missing, authorization denied',
                401
            )
        );
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.ACCESS_TOKEN.secret, {
            issuer: TOKEN_CONFIG.ACCESS_TOKEN.issuer,
            audience: TOKEN_CONFIG.ACCESS_TOKEN.audience
        });

        // Verify token type
        if (decoded.type !== 'access') {
            return res.status(401).json(
                responseDto(
                    null,
                    'Invalid token type for this operation',
                    401
                )
            );
        }

        req.user = decoded;
        req.tokenJTI = decoded.jti; // Store token ID for potential blacklisting
        next();
    } catch (err) {
        let errorMessage = 'Invalid or expired token';
        
        if (err.name === 'TokenExpiredError') {
            errorMessage = 'Token has expired';
        } else if (err.name === 'JsonWebTokenError') {
            errorMessage = 'Invalid token format';
        } else if (err.name === 'NotBeforeError') {
            errorMessage = 'Token not active yet';
        }

        return res.status(401).json(
            responseDto(
                null,
                errorMessage,
                401
            )
        );
    }
};

/**
 * JWT authentication middleware for temporary tokens
 * @param {string|Array} allowedPurposes - Allowed purposes for the temp token
 */
const authenticateTemp = (allowedPurposes = []) => {
    return (req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json(
                responseDto(
                    null,
                    'No temporary token provided',
                    401
                )
            );
        }

        const token = authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json(
                responseDto(
                    null,
                    'Temporary token missing',
                    401
                )
            );
        }

        try {
            const decoded = jwt.verify(token, TOKEN_CONFIG.TEMP_TOKEN.secret, {
                issuer: TOKEN_CONFIG.TEMP_TOKEN.issuer,
                audience: TOKEN_CONFIG.TEMP_TOKEN.audience
            });

            // Verify token type
            if (decoded.type !== 'temp') {
                return res.status(401).json(
                    responseDto(
                        null,
                        'Invalid token type for temporary operation',
                        401
                    )
                );
            }

            // Verify purpose if specified
            if (allowedPurposes.length > 0 && !allowedPurposes.includes(decoded.purpose)) {
                return res.status(401).json(
                    responseDto(
                        null,
                        'Token not authorized for this operation',
                        401
                    )
                );
            }

            req.tempUser = decoded;
            req.tempTokenJTI = decoded.jti;
            next();
        } catch (err) {
            let errorMessage = 'Invalid or expired temporary token';
            
            if (err.name === 'TokenExpiredError') {
                errorMessage = 'Temporary token has expired';
            } else if (err.name === 'JsonWebTokenError') {
                errorMessage = 'Invalid temporary token format';
            }

            return res.status(401).json(
                responseDto(
                    null,
                    errorMessage,
                    401
                )
            );
        }
    };
};

/**
 * Refresh token authentication middleware
 */
const authenticateRefresh = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json(
            responseDto(
                null,
                'No refresh token provided',
                401
            )
        );
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json(
            responseDto(
                null,
                'Refresh token missing',
                401
            )
        );
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.REFRESH_TOKEN.secret, {
            issuer: TOKEN_CONFIG.REFRESH_TOKEN.issuer,
            audience: TOKEN_CONFIG.REFRESH_TOKEN.audience
        });

        // Verify token type
        if (decoded.type !== 'refresh') {
            return res.status(401).json(
                responseDto(
                    null,
                    'Invalid token type for refresh operation',
                    401
                )
            );
        }

        req.refreshUser = decoded;
        req.refreshTokenJTI = decoded.jti;
        next();
    } catch (err) {
        let errorMessage = 'Invalid or expired refresh token';
        
        if (err.name === 'TokenExpiredError') {
            errorMessage = 'Refresh token has expired, please login again';
        } else if (err.name === 'JsonWebTokenError') {
            errorMessage = 'Invalid refresh token format';
        }

        return res.status(401).json(
            responseDto(
                null,
                errorMessage,
                401
            )
        );
    }
};

/**
 * JWT for mobile customer app (Flutter); audience agent360-customers
 */
const authenticateCustomerApp = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json(
            responseDto(null, 'No token provided, authorization denied', 401)
        );
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json(
            responseDto(null, 'Token missing, authorization denied', 401)
        );
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.CUSTOMER_ACCESS.secret, {
            issuer: TOKEN_CONFIG.CUSTOMER_ACCESS.issuer,
            audience: TOKEN_CONFIG.CUSTOMER_ACCESS.audience
        });

        if (decoded.type !== 'access') {
            return res.status(401).json(
                responseDto(null, 'Invalid token type for this operation', 401)
            );
        }

        req.customerJwt = decoded;
        req.accountId = decoded.accountId;
        req.tenantCompanyId = decoded.company;
        next();
    } catch (err) {
        let errorMessage = 'Invalid or expired token';
        if (err.name === 'TokenExpiredError') {
            errorMessage = 'Token has expired';
        } else if (err.name === 'JsonWebTokenError') {
            errorMessage = 'Invalid token format';
        }
        return res.status(401).json(responseDto(null, errorMessage, 401));
    }
};

/** Sets req.accountId when a valid customer access token is present; never returns 401. */
const optionalAuthenticateCustomerApp = (req, res, next) => {
    req.accountId = null;
    req.customerJwt = null;
    req.tenantCompanyId = null;

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.CUSTOMER_ACCESS.secret, {
            issuer: TOKEN_CONFIG.CUSTOMER_ACCESS.issuer,
            audience: TOKEN_CONFIG.CUSTOMER_ACCESS.audience
        });
        if (decoded.type === 'access' && decoded.accountId) {
            req.customerJwt = decoded;
            req.accountId = decoded.accountId;
            req.tenantCompanyId = decoded.company;
        }
    } catch (err) {
        // optional: invalid token is ignored
    }

    next();
};

const optionalAuth = (req, res, next) => {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        req.user = null;
        return next();
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
        req.user = null;
        return next();
    }

    try {
        const decoded = jwt.verify(token, TOKEN_CONFIG.ACCESS_TOKEN.secret, {
            issuer: TOKEN_CONFIG.ACCESS_TOKEN.issuer,
            audience: TOKEN_CONFIG.ACCESS_TOKEN.audience
        });

        if (decoded.type === 'access') {
            req.user = decoded;
            req.tokenJTI = decoded.jti;
        } else {
            req.user = null;
        }
    } catch (err) {
        req.user = null;
    }

    next();
};

/**
 * Role-based authorization middleware
 * @param {string|Array} roles - Required roles
 */
const authorize = (roles = []) => {
    if (typeof roles === 'string') {
        roles = [roles];
    }

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json(
                responseDto(
                    null,
                    'Authentication required',
                    401
                )
            );
        }

        if (roles.length === 0) {
            return next();
        }

        const userRoles = req.user.roles || [];
        const hasPermission = roles.some(role => userRoles.includes(role));

        if (!hasPermission) {
            return res.status(403).json(
                responseDto(
                    null,
                    'Insufficient permissions',
                    403
                )
            );
        }

        next();
    };
};

/**
 * Utility function to decode token without verification (for debugging)
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
const decodeToken = (token) => {
    try {
        return jwt.decode(token, { complete: true });
    } catch (err) {
        return null;
    }
};

/**
 * Check if token is expired without verification
 * @param {string} token - JWT token
 * @returns {boolean} True if expired
 */
const isTokenExpired = (token) => {
    try {
        const decoded = jwt.decode(token);
        if (!decoded || !decoded.exp) {
            return true;
        }
        return Date.now() >= decoded.exp * 1000;
    } catch (err) {
        return true;
    }
};

module.exports = {
    // Middleware functions
    validateRequest,
    authenticate,
    authenticateCustomerApp,
    optionalAuthenticateCustomerApp,
    authenticateTemp,
    authenticateRefresh,
    optionalAuth,
    authorize,
    
    // Token generation utilities
    generateTokens,
    
    // Utility functions
    decodeToken,
    isTokenExpired,
    
    // Configuration
    TOKEN_CONFIG
};