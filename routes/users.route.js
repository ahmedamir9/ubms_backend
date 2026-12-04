import express from "express";
import { CreateAdmin, CreateDriver, deleteAdmin, deleteDriver, displayAllUsers, getAllAdmins, getAllDrivers, getSingelAdmin, getSingleDriver, login, logout, getMe, register, updateAdmin, updateDriver } from "../controllers/users.controller.js";
import { isAdmin, verifyToken } from "../middleware/verifyToken.js";

const router = express.Router()

router.get('/me', verifyToken, getMe)
router.post('/logout', logout)

router.get('/', verifyToken, isAdmin, displayAllUsers)
router.post("/register", register)
router.post("/login", login)

router.post("/drivers/create", verifyToken, isAdmin, CreateDriver)
router.patch("/drivers/update", verifyToken, isAdmin, updateDriver)
router.delete("/drivers/delete", verifyToken, isAdmin, deleteDriver)
router.get('/drivers', verifyToken, isAdmin, getAllDrivers)
router.get("/drivers/single-driver", verifyToken, isAdmin, getSingleDriver)


router.post("/admins/create", verifyToken, isAdmin, CreateAdmin)
router.patch("/admins/update", verifyToken, isAdmin, updateAdmin)
router.delete("/admins/delete", verifyToken, isAdmin, deleteAdmin)
router.get("/admins", verifyToken, isAdmin, getAllAdmins)
router.get("/admins/single-admin", verifyToken, isAdmin, getSingelAdmin)



export default router