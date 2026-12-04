import e from "express";
import { CreateBus, deleteBus, getAllBuses, getSingleBus, updateBus, updateBusStatus } from "../controllers/buses.controller.js";
import { isAdmin, verifyToken } from "../middleware/verifyToken.js";

const router = e.Router()

router.get("/", verifyToken, isAdmin, getAllBuses)
router.post("/create", verifyToken, isAdmin, CreateBus)
router.patch('/update', verifyToken, isAdmin, updateBus)
router.patch('/status', verifyToken, isAdmin, updateBusStatus)
router.delete("/delete", verifyToken, isAdmin, deleteBus)
router.get("/single-bus", verifyToken, isAdmin, getSingleBus)


export default router