import pool from '../config/db.js'
import { hashPassword, verifyPassword } from '../assets/passwordEncript.js'
import { generateTokens } from '../assets/tokenManage.js'

export const register = async (req, res) => {
    try {
        const { name, phone, email, password } = req.body

        if (!name || !phone || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        if (name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters, Please Enter your full name again" })
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: "Invalid email format" })
        }

        const phoneRegex = /^01[0125]\d{8}$/;
        if (phone.trim().length < 10 || !phoneRegex.test(phone)) {
            return res.status(400).json({ success: false, message: "Invalid phone format" })
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Invalid password format, Please enter 8 characters of more " })
        }

        const [searchForUser] = await pool.query("SELECT * fROM Users WHERE Email = ? OR Phone = ? LIMIT 1", [email, phone])
        if (searchForUser.length > 0) {
            return res.status(409).json({ success: false, message: "Email or Phone is already registered " })
        }

        const hashedPassword = await hashPassword(password)
        const [newUser] = await pool.query('INSERT INTO Users (Name, Phone, Email, Password, Role) VALUES (?, ?, ? ,?, ?)', [name, phone, email, hashedPassword, "User"])
        const token = generateTokens(newUser.insertId, "User")

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000
        })
        res.status(201).json({ success: true, user: { id: newUser.insertId, name, phone, email, role: "User" } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required'" })
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: "Invalid email format" })
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Invalid password format, Please enter 8 characters of more " })
        }

        const [user] = await pool.query("SELECT * FROM Users WHERE Email = ? LIMIT 1", [email])
        if (user.length == 0) {
            return res.status(401).json({ success: false, message: "Wrong Email or Password" })
        }

        const checkPassworc = await verifyPassword(password, user[0].Password)
        if (checkPassworc) {
            const token = generateTokens(user[0].UserId, user[0].Role)
            res.cookie('token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
                maxAge: 30 * 24 * 60 * 60 * 1000
            })

            res.status(200).json({ success: true, user: { id: user[0].UserId, name: user[0].Name, email: user[0].Email, phone: user[0].Phone, role: user[0].Role } })
        } else {
            res.status(401).json({ success: false, message: "Wrong Email or Password" })
        }

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }

}

export const displayAllUsers = async (req, res) => {
    try {
        const [users] = await pool.query("SELECT * FROM Users")
        res.status(200).json({ success: true, users })
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const CreateDriver = async (req, res) => {
    try {
        const { name, phone, email, password } = req.body

        if (!name || !phone || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        if (name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters, Please Enter your full name again" })
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: "Invalid email format" })
        }

        const phoneRegex = /^01[0125]\d{8}$/;
        if (phone.trim().length < 10 || !phoneRegex.test(phone)) {
            return res.status(400).json({ success: false, message: "Invalid phone format" })
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Invalid password format, Please enter 8 characters of more " })
        }

        const [searchForUser] = await pool.query("SELECT * fROM Users WHERE Email = ? OR Phone = ? LIMIT 1", [email, phone])
        if (searchForUser.length > 0) {
            return res.status(409).json({ success: false, message: "Email or Phone is already registered " })
        }

        const hashedPassword = await hashPassword(password)
        const [newUser] = await pool.query('INSERT INTO Users (Name, Phone, Email, Password, Role) VALUES (?, ?, ? ,?, ?)', [name, phone, email, hashedPassword, "Driver"])
        const token = generateTokens(newUser.insertId, "Admin")

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000
        })
        res.status(201).json({ success: true, user: { id: newUser.insertId, name, phone, email, role: "User" } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const updateDriver = async (req, res) => {
    try {
        const { userId, name, phone, email } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "User ID is required" })
        }

        if (!name && !phone && !email) {
            return res.status(400).json({ success: false, message: "At least one field to update is required" })
        }


        const [driver] = await pool.query("SELECT * FROM Users WHERE UserId = ? AND Role = ? LIMIT 1", [userId, "Driver"])
        if (driver.length === 0) {
            return res.status(404).json({ success: false, message: "Driver not found" })
        }

        const current = driver[0]

        if (name !== undefined && name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters" })
        }

        if (email !== undefined) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(email)) {
                return res.status(400).json({ success: false, message: "Invalid email format" })
            }
        }

        if (phone !== undefined) {
            const phoneRegex = /^01[0125]\d{8}$/
            if (!phoneRegex.test(phone)) {
                return res.status(400).json({ success: false, message: "Invalid phone format" })
            }
        }

        const updatedFields = {
            Name: name !== undefined ? name.trim() : current.Name,
            Phone: phone !== undefined ? phone : current.Phone,
            Email: email !== undefined ? email : current.Email,
        }

        const hasChanges =
            updatedFields.Name !== current.Name ||
            updatedFields.Phone !== current.Phone ||
            updatedFields.Email !== current.Email

        if (!hasChanges) {
            return res.status(200).json({ success: false, message: "No changes detected" })
        }

        if (email || phone) {
            const [conflict] = await pool.query(
                "SELECT * FROM Users WHERE (Email = ? OR Phone = ?) AND UserId != ? LIMIT 1",
                [updatedFields.Email, updatedFields.Phone, userId]
            )
            if (conflict.length > 0) {
                return res.status(409).json({ success: false, message: "Email or Phone is already used by another user" })
            }
        }

        await pool.query(
            "UPDATE Users SET Name = ?, Phone = ?, Email = ? WHERE UserId = ? AND Role = ?",
            [updatedFields.Name, updatedFields.Phone, updatedFields.Email, userId, "Driver"]
        )

        return res.status(200).json({ success: true, driver: { id: userId, ...updatedFields } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const deleteDriver = async (req, res) => {
    try {
        const { userId } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "User ID is required" })
        }

        const [driver] = await pool.query("SELECT * FROM Users WHERE UserId = ? AND Role = ? LIMIT 1", [userId, "Driver"])
        if (driver.length === 0) {
            return res.status(404).json({ success: false, message: "Driver not found" })
        }

        await pool.query("DELETE FROM Users WHERE UserId = ? AND Role = ?", [userId, "Driver"])

        return res.status(200).json({ success: true, message: "Driver deleted successfully" })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getAllDrivers = async (req, res) => {
    try {
        const [drivers] = await pool.query("SELECT * FROM Users WHERE Role = ?", ["Driver"])
        res.status(200).json({ success: true, drivers })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getSingleDriver = async (req, res) => {
    try {
        const { userId } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "This field is required" })
        }

        const [driver] = await pool.query("SELECT * FROM Users WHERE Role = ? AND UserId = ? LIMIT 1", ["Driver", userId])

        if (driver.length == 0) {
            return res.status(404).json({ success: false, message: "Driver not found" })
        }

        res.status(200).json({ success: true, driver: { ...driver[0] } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const CreateAdmin = async (req, res) => {
    try {
        const { name, phone, email, password } = req.body

        if (!name || !phone || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        if (name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters, Please Enter your full name again" })
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            return res.status(400).json({ success: false, message: "Invalid email format" })
        }

        const phoneRegex = /^01[0125]\d{8}$/;
        if (phone.trim().length < 10 || !phoneRegex.test(phone)) {
            return res.status(400).json({ success: false, message: "Invalid phone format" })
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Invalid password format, Please enter 8 characters of more " })
        }

        const [searchForUser] = await pool.query("SELECT * fROM Users WHERE Email = ? OR Phone = ? LIMIT 1", [email, phone])
        if (searchForUser.length > 0) {
            return res.status(409).json({ success: false, message: "Email or Phone is already registered " })
        }

        const hashedPassword = await hashPassword(password)
        const [newUser] = await pool.query('INSERT INTO Users (Name, Phone, Email, Password, Role) VALUES (?, ?, ? ,?, ?)', [name, phone, email, hashedPassword, "Admin"])
        const token = generateTokens(newUser.insertId, "Admin")

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 30 * 24 * 60 * 60 * 1000
        })
        res.status(201).json({ success: true, user: { id: newUser.insertId, name, phone, email, role: "User" } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const updateAdmin = async (req, res) => {
    try {
        const { userId, name, phone, email } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "User ID is required" })
        }

        if (!name && !phone && !email) {
            return res.status(400).json({ success: false, message: "At least one field to update is required" })
        }

        const [admin] = await pool.query("SELECT * FROM Users WHERE UserId = ? AND Role = ? LIMIT 1", [userId, "Admin"])
        if (admin.length === 0) {
            return res.status(404).json({ success: false, message: "Admin not found" })
        }

        const current = admin[0]

        if (name !== undefined && name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters" })
        }

        if (email !== undefined) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
            if (!emailRegex.test(email)) {
                return res.status(400).json({ success: false, message: "Invalid email format" })
            }
        }

        if (phone !== undefined) {
            const phoneRegex = /^01[0125]\d{8}$/
            if (!phoneRegex.test(phone)) {
                return res.status(400).json({ success: false, message: "Invalid phone format" })
            }
        }

        const updatedFields = {
            Name: name !== undefined ? name.trim() : current.Name,
            Phone: phone !== undefined ? phone : current.Phone,
            Email: email !== undefined ? email : current.Email,
        }

        const hasChanges =
            updatedFields.Name !== current.Name ||
            updatedFields.Phone !== current.Phone ||
            updatedFields.Email !== current.Email

        if (!hasChanges) {
            return res.status(200).json({ success: false, message: "No changes detected" })
        }

        if (email || phone) {
            const [conflict] = await pool.query(
                "SELECT * FROM Users WHERE (Email = ? OR Phone = ?) AND UserId != ? LIMIT 1",
                [updatedFields.Email, updatedFields.Phone, userId]
            )
            if (conflict.length > 0) {
                return res.status(409).json({ success: false, message: "Email or Phone is already used by another user" })
            }
        }

        await pool.query(
            "UPDATE Users SET Name = ?, Phone = ?, Email = ? WHERE UserId = ? AND Role = ?",
            [updatedFields.Name, updatedFields.Phone, updatedFields.Email, userId, "Admin"]
        )

        return res.status(200).json({ success: true, admin: { id: userId, ...updatedFields } })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const deleteAdmin = async (req, res) => {
    try {
        const { userId } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "User ID is required" })
        }

        const [admin] = await pool.query("SELECT * FROM Users WHERE UserId = ? AND Role = ? LIMIT 1", [userId, "Admin"])
        if (admin.length === 0) {
            return res.status(404).json({ success: false, message: "Admin not found" })
        }

        await pool.query("DELETE FROM Users WHERE UserId = ? AND Role = ?", [userId, "Admin"])

        return res.status(200).json({ success: true, message: "Admin deleted successfully" })

    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getAllAdmins = async (req, res) => {
    try {
        const [admins] = await pool.query("SELECT * FROM Users WHERE Role = ?", ["Admin"])
        res.status(200).json({ success: true, admins })
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getSingelAdmin = async (req, res) => {
    try {
        const { userId } = req.body

        if (!userId) {
            return res.status(400).json({ success: false, message: "This field is required" })
        }

        const [admin] = await pool.query("SELECT * FROM Users WHERE Role = ? AND UserId = ?", ["Admin", userId])

        if (admin.length == 0) {
            return res.status(400).json({ success: false, message: "Admin not found" })
        }

        res.status(200).json({ success: true, admin: { ...admin[0] } })
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getMe = async (req, res) => {
    try {
        const userId = req.user?.UserId

        if (!userId) {
            return res.status(401).json({ success: false, message: "Not authenticated" })
        }

        const [user] = await pool.query(
            "SELECT UserId, Name, Email, Phone, Role FROM Users WHERE UserId = ? LIMIT 1",
            [userId]
        )

        if (user.length === 0) {
            return res.status(404).json({ success: false, message: "User not found" })
        }

        res.status(200).json({
            success: true,
            user: {
                id: user[0].UserId,
                name: user[0].Name,
                email: user[0].Email,
                phone: user[0].Phone,
                role: user[0].Role,
            }
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const logout = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    })
    res.status(200).json({ success: true, message: "Logged out successfully" })
}