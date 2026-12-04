import e from "express";
import { isAdmin, verifyToken } from "../middleware/verifyToken.js";
import { CreateLocation, deleteLocation, getAllLocations, getSingleLocation, updateLocation } from "../controllers/locations.controller.js";

const router = e.Router()

router.get('/', verifyToken, getAllLocations)
router.get("/single-location", verifyToken, getSingleLocation)
router.get("/:id", verifyToken, getSingleLocation)
router.post('/create', verifyToken, isAdmin, CreateLocation)
router.patch('/update', verifyToken, isAdmin, updateLocation)
router.delete('/delete', verifyToken, isAdmin, deleteLocation)

export default router