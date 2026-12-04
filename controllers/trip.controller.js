import pool from "../config/db.js";

export const getAllTrips = async (req, res) => {
    try {
        const [trips] = await pool.query(`
            SELECT 
                t.*,
                b.BusNumber,
                b.PlateNumber,
                b.Capacity,
                lo.Name AS OriginName,
                lo.Address AS OriginAddress,
                lo.Latitude AS OriginLatitude,
                lo.Longitude AS OriginLongitude,
                ld.Name AS DestinationName,
                ld.Address AS DestinationAddress,
                ld.Latitude AS DestinationLatitude,
                ld.Longitude AS DestinationLongitude,
                u.Name AS DriverName,
                (SELECT COUNT(*) FROM Bookings bk WHERE bk.TripId = t.TripId AND bk.Status = 'Confirmed') AS BookingCount
            FROM Trips t
            LEFT JOIN Buses b ON t.BusId = b.BusId
            LEFT JOIN Locations lo ON t.OriginId = lo.LocationsId
            LEFT JOIN Locations ld ON t.DestinationId = ld.LocationsId
            LEFT JOIN Users u ON t.DriverId = u.UserId
            ORDER BY t.DepartureDateTime ASC
        `)

        if (trips.length === 0) {
            return res.status(404).json({ success: false, message: "No trips found" })
        }

        return res.status(200).json({ success: true, trips })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const createTrip = async (req, res) => {
    try {
        const { driverId, busId, originId, destinationId, departureDateTime, expectedArrivalTime, direction } = req.body

        if (!driverId || !busId || !originId || !destinationId || !departureDateTime || !expectedArrivalTime || !direction) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const validDirections = ["Outbound", "Return"]
        if (!validDirections.includes(direction)) {
            return res.status(400).json({ success: false, message: "Direction must be 'Outbound' or 'Return'" })
        }

        if (originId == destinationId) {
            return res.status(400).json({ success: false, message: "Origin and destination cannot be the same" })
        }

        const departure = new Date(departureDateTime)
        const arrival = new Date(expectedArrivalTime)
        if (isNaN(departure.getTime()) || isNaN(arrival.getTime())) {
            return res.status(400).json({ success: false, message: "Invalid date format" })
        }
        if (departure >= arrival) {
            return res.status(400).json({ success: false, message: "Departure time must be before arrival time" })
        }

        const [driver] = await pool.query(
            "SELECT UserId FROM Users WHERE UserId = ? AND Role = 'Driver' LIMIT 1",
            [driverId]
        )
        if (driver.length === 0) {
            return res.status(404).json({ success: false, message: "Driver not found" })
        }

        const [bus] = await pool.query(
            "SELECT BusId FROM Buses WHERE BusId = ? AND Status = 'Active' LIMIT 1",
            [busId]
        )
        if (bus.length === 0) {
            return res.status(404).json({ success: false, message: "Bus not found or inactive" })
        }

        const [origin] = await pool.query(
            "SELECT LocationsId FROM Locations WHERE LocationsId = ? LIMIT 1",
            [originId]
        )
        if (origin.length === 0) {
            return res.status(404).json({ success: false, message: "Origin location not found" })
        }

        const [destination] = await pool.query(
            "SELECT LocationsId FROM Locations WHERE LocationsId = ? LIMIT 1",
            [destinationId]
        )
        if (destination.length === 0) {
            return res.status(404).json({ success: false, message: "Destination location not found" })
        }

        const [conflicts] = await pool.query(`
            SELECT DriverId, BusId FROM Trips
            WHERE Status NOT IN ('Cancelled', 'Completed')
            AND DepartureDateTime < ?
            AND ExpectedArrivalTime > ?
            AND (DriverId = ? OR BusId = ?)
        `, [expectedArrivalTime, departureDateTime, driverId, busId])

        if (conflicts.length > 0) {
            const driverBusy = conflicts.some(c => c.DriverId == driverId)
            const busBusy = conflicts.some(c => c.BusId == busId)

            let conflictMsg
            if (driverBusy && busBusy) {
                conflictMsg = "Driver and Bus are both busy during this time slot"
            } else if (driverBusy) {
                conflictMsg = "Driver is already assigned to another trip during this time slot"
            } else {
                conflictMsg = "Bus is already assigned to another trip during this time slot"
            }

            return res.status(409).json({ success: false, message: conflictMsg })
        }

        const [newTrip] = await pool.query(
            `INSERT INTO Trips (DriverId, BusId, OriginId, DestinationId, DepartureDateTime, ExpectedArrivalTime, Direction, Status)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'Scheduled')`,
            [driverId, busId, originId, destinationId, departureDateTime, expectedArrivalTime, direction]
        )

        return res.status(201).json({
            success: true,
            trip: {
                id: newTrip.insertId,
                driverId, busId, originId, destinationId,
                departureDateTime, expectedArrivalTime,
                direction, status: "Scheduled"
            }
        })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const updateTrip = async (req, res) => {
    try {
        const { tripId, driverId, busId, originId, destinationId, departureDateTime, expectedArrivalTime, direction } = req.body

        if (!tripId) {
            return res.status(400).json({ success: false, message: "Trip ID is required" })
        }

        if (!driverId && !busId && !originId && !destinationId && !departureDateTime && !expectedArrivalTime && !direction) {
            return res.status(400).json({ success: false, message: "At least one field to update is required" })
        }

        const [trip] = await pool.query("SELECT * FROM Trips WHERE TripId = ? LIMIT 1", [tripId])
        if (trip.length === 0) {
            return res.status(404).json({ success: false, message: "Trip not found" })
        }

        const current = trip[0]

        if (current.Status === "Completed" || current.Status === "Cancelled") {
            return res.status(400).json({ success: false, message: `Cannot update a ${current.Status} trip` })
        }

        const now = new Date()
        const departure = new Date(current.DepartureDateTime)
        const msRemaining = departure - now
        const hoursRemaining = msRemaining / (1000 * 60 * 60)

        if (hoursRemaining < 5) {
            const minutesLeft = Math.max(0, Math.floor(msRemaining / (1000 * 60)))
            return res.status(400).json({
                success: false,
                message: `Cannot update trip — only ${minutesLeft} minute(s) remaining before departure. Must be at least 5 hours.`
            })
        }

        if (direction !== undefined && !["Outbound", "Return"].includes(direction)) {
            return res.status(400).json({ success: false, message: "Direction must be 'Outbound' or 'Return'" })
        }

        const updatedFields = {
            DriverId: driverId ?? current.DriverId,
            BusId: busId ?? current.BusId,
            OriginId: originId ?? current.OriginId,
            DestinationId: destinationId ?? current.DestinationId,
            DepartureDateTime: departureDateTime ?? current.DepartureDateTime,
            ExpectedArrivalTime: expectedArrivalTime ?? current.ExpectedArrivalTime,
            Direction: direction ?? current.Direction,
        }

        if (updatedFields.OriginId == updatedFields.DestinationId) {
            return res.status(400).json({ success: false, message: "Origin and destination cannot be the same" })
        }

        if (new Date(updatedFields.DepartureDateTime) >= new Date(updatedFields.ExpectedArrivalTime)) {
            return res.status(400).json({ success: false, message: "Departure time must be before arrival time" })
        }

        const hasChanges =
            updatedFields.DriverId != current.DriverId ||
            updatedFields.BusId != current.BusId ||
            updatedFields.OriginId != current.OriginId ||
            updatedFields.DestinationId != current.DestinationId ||
            updatedFields.Direction !== current.Direction ||
            new Date(updatedFields.DepartureDateTime).getTime() !== new Date(current.DepartureDateTime).getTime() ||
            new Date(updatedFields.ExpectedArrivalTime).getTime() !== new Date(current.ExpectedArrivalTime).getTime()

        if (!hasChanges) {
            return res.status(200).json({ success: false, message: "No changes detected" })
        }

        await pool.query(
            `UPDATE Trips SET DriverId = ?, BusId = ?, OriginId = ?, DestinationId = ?,
             DepartureDateTime = ?, ExpectedArrivalTime = ?, Direction = ? WHERE TripId = ?`,
            [
                updatedFields.DriverId, updatedFields.BusId,
                updatedFields.OriginId, updatedFields.DestinationId,
                updatedFields.DepartureDateTime, updatedFields.ExpectedArrivalTime,
                updatedFields.Direction, tripId
            ]
        )

        return res.status(200).json({ success: true, trip: { id: tripId, ...updatedFields } })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}


export const deleteTrip = async (req, res) => {
    try {
        const { tripId } = req.body

        if (!tripId) {
            return res.status(400).json({ success: false, message: "Trip ID is required" })
        }

        const [trip] = await pool.query("SELECT * FROM Trips WHERE TripId = ? LIMIT 1", [tripId])
        if (trip.length === 0) {
            return res.status(404).json({ success: false, message: "Trip not found" })
        }

        if (trip[0].Status === "In Progress") {
            return res.status(400).json({ success: false, message: "Cannot delete a trip that is In Progress" })
        }

        // تحقق إن الرحلة فاضلها أكتر من 5 ساعات
        const now = new Date()
        const departure = new Date(trip[0].DepartureDateTime)
        const msRemaining = departure - now
        const hoursRemaining = msRemaining / (1000 * 60 * 60)

        if (hoursRemaining < 5) {
            const minutesLeft = Math.max(0, Math.floor(msRemaining / (1000 * 60)))
            return res.status(400).json({
                success: false,
                message: `Cannot delete trip — only ${minutesLeft} minute(s) remaining before departure. Must be at least 5 hours.`
            })
        }

        await pool.query("DELETE FROM Trips WHERE TripId = ?", [tripId])

        return res.status(200).json({ success: true, message: "Trip deleted successfully" })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const changeTripStatus = async (req, res) => {
    try {
        const { tripId, status } = req.body

        if (!tripId || !status) {
            return res.status(400).json({ success: false, message: "Trip ID and status are required" })
        }

        const validStatuses = ["Scheduled", "In Progress", "Completed", "Cancelled"]
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status. Must be: Scheduled, In Progress, Completed, or Cancelled" })
        }

        const [trip] = await pool.query("SELECT * FROM Trips WHERE TripId = ? LIMIT 1", [tripId])
        if (trip.length === 0) {
            return res.status(404).json({ success: false, message: "Trip not found" })
        }

        const currentStatus = trip[0].Status

        // السواق يقدر يغير الحالة بس لو وقت الانطلاق وصل أو فات
        if (req.user.Role === "Driver") {
            const now = new Date()
            const departure = new Date(trip[0].DepartureDateTime)

            if (now < departure) {
                const minutesLeft = Math.ceil((departure - now) / (1000 * 60))
                return res.status(400).json({
                    success: false,
                    message: `Driver cannot change status before departure time. Trip starts in ${minutesLeft} minute(s).`
                })
            }

            // السواق يقدر يغير لـ "In Progress" أو "Completed" بس
            const driverAllowedStatuses = ["In Progress", "Completed"]
            if (!driverAllowedStatuses.includes(status)) {
                return res.status(403).json({
                    success: false,
                    message: "Driver can only set status to 'In Progress' or 'Completed'"
                })
            }
        }

        if (currentStatus === "Completed" || currentStatus === "Cancelled") {
            return res.status(400).json({ success: false, message: `Cannot change status of a ${currentStatus} trip` })
        }

        if (currentStatus === status) {
            return res.status(200).json({ success: false, message: "Trip is already in this status" })
        }

        let completedAt = null
        if (status === "Completed") {
            completedAt = new Date()
            await pool.query(
                "UPDATE Trips SET Status = ?, CompletedAt = ? WHERE TripId = ?",
                [status, completedAt, tripId]
            )
        } else {
            await pool.query(
                "UPDATE Trips SET Status = ? WHERE TripId = ?",
                [status, tripId]
            )
        }

        return res.status(200).json({
            success: true,
            message: status === "Completed"
                ? "Trip marked as Completed. Will be auto-deleted after 1 week."
                : `Trip status changed to ${status}`,
            trip: { id: tripId, status, ...(completedAt && { completedAt }) }
        })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getSingelTrip = async (req, res) => {
    try {
        // يقبل tripId من query string: GET /api/trips/single-trip?tripId=5
        const tripId = req.query.tripId || req.body.tripId

        if (!tripId) {
            return res.status(400).json({ success: false, message: "The field is required" })
        }

        const [trip] = await pool.query(`
            SELECT 
                t.*,
                b.BusNumber,
                b.PlateNumber,
                b.Capacity,
                lo.Name AS OriginName,
                lo.Address AS OriginAddress,
                lo.Latitude AS OriginLatitude,
                lo.Longitude AS OriginLongitude,
                ld.Name AS DestinationName,
                ld.Address AS DestinationAddress,
                ld.Latitude AS DestinationLatitude,
                ld.Longitude AS DestinationLongitude,
                u.Name AS DriverName
            FROM Trips t
            LEFT JOIN Buses b ON t.BusId = b.BusId
            LEFT JOIN Locations lo ON t.OriginId = lo.LocationsId
            LEFT JOIN Locations ld ON t.DestinationId = ld.LocationsId
            LEFT JOIN Users u ON t.DriverId = u.UserId
            WHERE t.TripId = ?
            LIMIT 1
        `, [tripId])

        if (trip.length == 0) {
            return res.status(404).json({ success: false, message: "cannot find this trip" })
        }

        res.status(200).json({ success: true, trip: { ...trip[0] } })

    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}