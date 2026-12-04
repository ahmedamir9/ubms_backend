import pool from '../config/db.js'

export const getAllBuses = async (req, res) => {
    try {
        const [buses] = await pool.query("SELECT * FROM Buses")
        res.status(200).json({ success: true, buses })
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const CreateBus = async (req, res) => {
    try {
        const { busNumber, plateNumber, capacity, status } = req.body

        if (!busNumber || !plateNumber || !capacity || !status) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const plateNumberRegex = /^[A-Za-z]{3}[0-9]{3}$/
        if (!plateNumberRegex.test(plateNumber)) {
            return res.status(400).json({ success: false, message: "Invalid plate number format, please enter right format (AAANNN)" })
        }

        if (capacity <= 0) {
            return res.status(400).json({ success: false, message: "Capacity should be more than 0 at least" })
        }

        const statusVlaues = ['Active', 'Inactive']
        if (!statusVlaues.includes(status)) {
            return res.status(400).json({ success: false, message: "Status must be Active or Inactive" })
        }

        const [searchResult] = await pool.query("SELECT * FROM Buses WHERE BusNumber = ? OR PlateNumber = ?", [busNumber, plateNumber])
        if (searchResult.length > 0) {
            return res.status(409).json({ success: false, message: "Bus Number or Plate Number is already registered" })
        }

        const [newBus] = await pool.query("INSERT INTO Buses (BusNumber, PlateNumber, Capacity, Status) VALUES (?, ?, ?, ?)", [busNumber, plateNumber, capacity, status])

        if (newBus.affectedRows === 0) {
            return res.status(500).json({ success: false, message: "Cannot create bus" })
        }

        return res.status(201).json({ success: true, bus: { busNumber, plateNumber, capacity, status } })


    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const updateBusStatus = async (req, res) => {
    try {
        const { busId, busNumber, plateNumber } = req.body

        if (!busId || !busNumber || !plateNumber) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const plateNumberRegex = /^[A-Za-z]{3}[0-9]{3}$/
        if (!plateNumberRegex.test(plateNumber)) {
            return res.status(400).json({ success: false, message: "Invalid plate number format, please enter right format (AAANNN)" })
        }

        const [bus] = await pool.query("SELECT * FROM Buses WHERE BusId = ? AND BusNumber = ? AND PlateNumber = ? LIMIT 1", [busId, busNumber, plateNumber])
        if (bus.length === 0) {
            return res.status(409).json({ success: false, message: "Cann't find the bus" })
        }

        let newStatus
        if (bus[0].Status == "Active") {
            newStatus = "Inactive"
        } else {
            newStatus = "Active"
        }

        await pool.query("UPDATE Buses SET Status = ? WHERE BusId = ? AND BusNumber = ? AND PlateNumber = ?", [newStatus, busId, busNumber, plateNumber])

        const [newBus] = await pool.query("SELECT * FROM Buses WHERE BusId = ? AND BusNumber = ? AND PlateNumber = ? LIMIT 1", [busId, busNumber, plateNumber])

        res.status(201).json({ success: true, bus: { ...newBus[0] } })

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const updateBus = async (req, res) => {
    try {
        const { busId, busNumber, plateNumber, capacity } = req.body

        if (!busId) {
            return res.status(400).json({ success: false, message: "Bus ID is required" })
        }

        if (!busNumber && !plateNumber && !capacity) {
            return res.status(400).json({ success: false, message: "At least one field to update is required" })
        }

        const [bus] = await pool.query("SELECT * FROM Buses WHERE BusId = ? LIMIT 1", [busId])
        if (bus.length === 0) {
            return res.status(404).json({ success: false, message: "Bus not found" })
        }

        const currentBus = bus[0]

        if (plateNumber !== undefined) {
            const plateNumberRegex = /^[A-Za-z]{3}[0-9]{3}$/
            if (!plateNumberRegex.test(plateNumber)) {
                return res.status(400).json({ success: false, message: "Invalid plate number format, please enter right format (AAANNN)" })
            }
        }

        if (capacity !== undefined && capacity <= 0) {
            return res.status(400).json({ success: false, message: "Capacity should be more than 0 at least" })
        }

        const updatedFields = {
            BusNumber: busNumber !== undefined ? busNumber : currentBus.BusNumber,
            PlateNumber: plateNumber !== undefined ? plateNumber : currentBus.PlateNumber,
            Capacity: capacity !== undefined ? capacity : currentBus.Capacity,
        }

        const hasChanges =
            updatedFields.BusNumber !== currentBus.BusNumber ||
            updatedFields.PlateNumber !== currentBus.PlateNumber ||
            updatedFields.Capacity !== currentBus.Capacity

        if (!hasChanges) {
            return res.status(200).json({ success: false, message: "No changes detected" })
        }

        if (busNumber || plateNumber) {
            const [conflict] = await pool.query(
                "SELECT * FROM Buses WHERE (BusNumber = ? OR PlateNumber = ?) AND BusId != ?",
                [updatedFields.BusNumber, updatedFields.PlateNumber, busId]
            )
            if (conflict.length > 0) {
                return res.status(409).json({ success: false, message: "Bus Number or Plate Number is already used by another bus" })
            }
        }

        await pool.query(
            "UPDATE Buses SET BusNumber = ?, PlateNumber = ?, Capacity = ? WHERE BusId = ?",
            [updatedFields.BusNumber, updatedFields.PlateNumber, updatedFields.Capacity, busId]
        )

        return res.status(200).json({ success: true, bus: { busId, ...updatedFields } })

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const deleteBus = async (req, res) => {
    try {
        const { busId, busNumber, plateNumber } = req.body

        if (!busId || !busNumber || !plateNumber) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const plateNumberRegex = /^[A-Za-z]{3}[0-9]{3}$/
        if (!plateNumberRegex.test(plateNumber)) {
            return res.status(400).json({ success: false, message: "Invalid plate number format, please enter right format (AAANNN)" })
        }

        const [bus] = await pool.query("SELECT * FROM Buses WHERE BusId = ? AND BusNumber = ? AND PlateNumber = ? LIMIT 1", [busId, busNumber, plateNumber])
        if (bus.length === 0) {
            return res.status(409).json({ success: false, message: "Cann't find the bus" })
        }

        await pool.query("DELETE FROM Buses WHERE BusId = ? AND BusNumber = ? AND PlateNumber = ?", [busId, busNumber, plateNumber])

        res.status(201).json({ success: true, message: 'Bus deleted ' })

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const getSingleBus = async (req, res) => {
    try {
        const { busId } = req.body

        if (!busId) {
            return res.status(400).json({ success: false, message: "This field is required" })
        }

        const [bus] = await pool.query("SELECT * FROM Buses WHERE BusId = ? LIMIT 1", [busId])

        if (bus.length == 0) {
            return res.status(404).json({ success: false, message: "Bus not found" })
        }

        res.status(200).json({ success: true, bus: { ...bus[0] } })
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}