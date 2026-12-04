import jwt from "jsonwebtoken"
import 'dotenv/config.js'

export const generateTokens = (UserId, Role) => {
    return jwt.sign(
        { UserId, Role },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
    )
}

