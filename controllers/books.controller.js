import pool from '../config/db.js'

export const getBooks = async (req, res) => {
    try {
        const userId = req.userId
        if (!userId) {
            return res.status(400).json({ success: false, message: "This field is required" })
        }

        const [books] = await pool.query("SELECT * FROM Bookings WHERE UserId = ?", [userId])

        if (books.length == 0) {
            return res.status(404).json({ success: false, message: "No books find" })
        }

        res.status(201).json({ success: true, books })

    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getSingleBook = async (req, res) => {
    try {
        const { bookId } = req.body
        const userId = req.userId

        if (!userId || !bookId) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const [book] = await pool.query("SELECT * FROM Bookings WHERE UserId = ? AND BookId = ? LIMIT 1", [userId, bookId])

        if (book.length == 0) {
            return res.status(404).json({ success: false, message: "Book not found" })
        }

        res.status(201).json({ success: true, book: { ...book[0] } })

    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const createBook = async (req, res) => {
    try {
        const { tripId } = req.body
        const userId = req.userId

        if (!tripId) {
            return res.status(400).json({ success: false, message: "This field is required" })
        }

        const [trip] = await pool.query("SELECT * FROM Trips WHERE TripId = ? LIMIT 1", [tripId])
        if (trip.length == 0) {
            return res.status(404).json({ success: false, message: "Cannot find this trip" })
        }

        if (trip[0].Status !== "Scheduled") {
            return res.status(400).json({ success: false, message: "Cannot book a trip that is not Scheduled" })
        }

        const [existing] = await pool.query(
            "SELECT * FROM Bookings WHERE UserId = ? AND TripId = ? LIMIT 1",
            [userId, tripId]
        )
        if (existing.length > 0) {
            return res.status(409).json({ success: false, message: "You already booked this trip" })
        }

        const [timeConflict] = await pool.query(`
            SELECT B.BookId, T.DepartureDateTime, T.ExpectedArrivalTime
            FROM Bookings B
            JOIN Trips T ON B.TripId = T.TripId
            WHERE B.UserId = ?
            AND B.Status = 'Confirmed'
            AND T.Status NOT IN ('Cancelled', 'Completed')
            AND T.DepartureDateTime  < ?
            AND T.ExpectedArrivalTime > ?
        `, [userId, trip[0].ExpectedArrivalTime, trip[0].DepartureDateTime])

        if (timeConflict.length > 0) {
            const conflict = timeConflict[0]
            return res.status(409).json({
                success: false,
                message: `You already have a booking that overlaps with this trip's time (${conflict.DepartureDateTime} → ${conflict.ExpectedArrivalTime})`
            })
        }

        const bookDate = new Date()
        const [newBook] = await pool.query(
            "INSERT INTO Bookings (UserId, TripId, BookingDate) VALUES (?, ?, ?)",
            [userId, tripId, bookDate]
        )

        return res.status(201).json({
            success: true,
            book: { id: newBook.insertId, userId, tripId, bookDate, status: "Confirmed" }
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const changeBookSatus = async (req, res) => {
    try {
        const { bookId } = req.body
        const userId = req.userId

        if (!userId || !bookId) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        const [book] = await pool.query("SELECT * FROM Bookings WHERE UserId = ? AND BookId = ? LIMIT 1", [userId, bookId])

        if (book.length == 0) {
            return res.status(404).json({ success: false, message: "Book not found" })
        }

        let currentStatus = book[0].Status
        if (currentStatus == "Confirmed") {
            currentStatus = "Cancelled"
        } else {
            currentStatus = "Confirmed"
        }
        await pool.query("UPDATE Bookings SET Status = ? WHERE UserId = ? AND BookId = ? LIMIT 1", [currentStatus, userId, bookId])

        res.status(201).json({ success: true, book: { ...book[0], Status: currentStatus } })
    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getTripPassengers = async (req, res) => {
    try {
        const tripId = req.query.tripId
        if (!tripId) {
            return res.status(400).json({ success: false, message: "Trip ID is required" })
        }

        // If Driver, verify this trip belongs to them
        if (req.user.Role === "Driver") {
            const [trip] = await pool.query(
                "SELECT TripId FROM Trips WHERE TripId = ? AND DriverId = ? LIMIT 1",
                [tripId, req.user.UserId]
            )
            if (trip.length === 0) {
                return res.status(403).json({ success: false, message: "Access denied — this trip is not assigned to you" })
            }
        }

        const [passengers] = await pool.query(`
            SELECT b.BookId, b.UserId, b.Status, b.BookingDate,
                   u.Name, u.Email, u.Phone
            FROM Bookings b
            JOIN Users u ON b.UserId = u.UserId
            WHERE b.TripId = ? AND b.Status = 'Confirmed'
            ORDER BY b.BookingDate ASC
        `, [tripId])

        return res.status(200).json({
            success: true,
            passengers,
            count: passengers.length
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}
