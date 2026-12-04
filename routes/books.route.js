import e from "express";
import { attachUserId, verifyToken, isAdminOrDriver } from "../middleware/verifyToken.js";
import { changeBookSatus, createBook, getBooks, getSingleBook, getTripPassengers } from "../controllers/books.controller.js";

const router = e.Router()

router.get("/", verifyToken, attachUserId, getBooks)
router.get("/single-book", verifyToken, attachUserId, getSingleBook)
router.post("/create", verifyToken, attachUserId, createBook)
router.patch("/cancel", verifyToken, attachUserId, changeBookSatus)
router.get("/trip-passengers", verifyToken, isAdminOrDriver, getTripPassengers)

export default router
