import express from "express";
import { changeTripStatus, createTrip, deleteTrip, getAllTrips, getSingelTrip, updateTrip } from "../controllers/trip.controller.js";
import { isAdmin, isAdminOrDriver, verifyToken } from "../middleware/verifyToken.js";

const router = express.Router()

router.get("/", verifyToken, getAllTrips)
router.post("/create", verifyToken, isAdmin, createTrip)
router.patch("/update", verifyToken, isAdmin, updateTrip)
router.delete('/delete', verifyToken, isAdmin, deleteTrip)
router.patch("/change-status", verifyToken, isAdminOrDriver, changeTripStatus)
router.get("/single-trip", verifyToken, getSingelTrip)
export default router
