import jwt from 'jsonwebtoken'

export const verifyToken = (req, res, next) => {
    const token = req.cookies?.token

    if (!token) {
        return res.status(401).json({ success: false, message: "Not Authenticated" })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
        next()
    } catch (error) {
        console.error(error);
        return res.status(401).json({ success: false, message: "Invalid or expired token" })
    }
}

export const isAdmin = (req, res, next) => {
    if (req.user.Role !== "Admin") {
        return res.status(403).json({ success: false, message: "Access denied" })
    }
    next()
}

export const isDriver = (req, res, next) => {
    if (req.user.Role !== "Driver") {
        return res.status(403).json({ success: false, message: "Access denied" })
    }
    next()
}

export const isAdminOrDriver = (req, res, next) => {
    if (req.user.Role !== "Admin" && req.user.Role !== "Driver") {
        return res.status(403).json({ success: false, message: "Access denied" })
    }
    next()
}

export const attachUserId = (req, res, next) => {
    const userId = req.user?.UserId 

    if (!userId) {
        return res.status(401).json({ success: false, message: "User ID not found in token" })
    }

    req.userId = userId
    next()
}