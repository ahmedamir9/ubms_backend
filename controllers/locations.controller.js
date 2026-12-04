import pool from '../config/db.js'

export const getAllLocations = async (req, res) => {
    try {
        const [locations] = await pool.query("SELECT * FROM Locations")
        if (locations.length == 0) {
            return res.status(404).json({ success: false, message: "No locations found" })
        }
        res.status(200).json({ success: true, locations })
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const CreateLocation = async (req, res) => {
    try {
        const { name, address, latitude, longitude } = req.body

        if (!name || !address || !latitude || !longitude) {
            return res.status(400).json({ success: false, message: "All fields are required" })
        }

        if (name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters" })
        }

        if (address.trim().length <= 20) {
            return res.status(400).json({ success: false, message: "Address must be at least 20 characters" })
        }

        const lat = parseFloat(latitude)
        const lng = parseFloat(longitude)

        if (isNaN(lat) || lat < -90 || lat > 90) {
            return res.status(400).json({ success: false, message: "Invalid latitude, must be between -90 and 90" })
        }

        if (isNaN(lng) || lng < -180 || lng > 180) {
            return res.status(400).json({ success: false, message: "Invalid longitude, must be between -180 and 180" })
        }

        const [searchResult] = await pool.query("SELECT * FROM Locations WHERE Name = ? LIMIT 1", [name])
        if (searchResult.length > 0) {
            return res.status(409).json({ success: false, message: "Location name is already registered" })
        }

        const [newLocation] = await pool.query(
            "INSERT INTO Locations (Name, Address, Latitude, Longitude) VALUES (?, ?, ?, ?)",
            [name.trim(), address.trim(), lat, lng]
        )

        return res.status(201).json({ success: true, location: { id: newLocation.insertId, name, address, latitude: lat, longitude: lng } })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const updateLocation = async (req, res) => {
    try {
        const { locationId, name, address, latitude, longitude } = req.body

        if (!locationId) {
            return res.status(400).json({ success: false, message: "Location ID is required" })
        }

        if (!name && !address && !latitude && !longitude) {
            return res.status(400).json({ success: false, message: "At least one field to update is required" })
        }

        const [location] = await pool.query("SELECT * FROM Locations WHERE LocationsId = ? LIMIT 1", [locationId])
        if (location.length === 0) {
            return res.status(404).json({ success: false, message: "Location not found" })
        }

        const current = location[0]

        if (name !== undefined && name.trim().length <= 3) {
            return res.status(400).json({ success: false, message: "Name must be at least 3 characters" })
        }

        if (address !== undefined && address.trim().length <= 20) {
            return res.status(400).json({ success: false, message: "Address must be at least 20 characters" })
        }

        let lat = current.Latitude
        let lng = current.Longitude

        if (latitude !== undefined) {
            lat = parseFloat(latitude)
            if (isNaN(lat) || lat < -90 || lat > 90) {
                return res.status(400).json({ success: false, message: "Invalid latitude, must be between -90 and 90" })
            }
        }

        if (longitude !== undefined) {
            lng = parseFloat(longitude)
            if (isNaN(lng) || lng < -180 || lng > 180) {
                return res.status(400).json({ success: false, message: "Invalid longitude, must be between -180 and 180" })
            }
        }

        const updatedFields = {
            Name: name !== undefined ? name.trim() : current.Name,
            Address: address !== undefined ? address.trim() : current.Address,
            Latitude: lat,
            Longitude: lng,
        }

        const hasChanges =
            updatedFields.Name !== current.Name ||
            updatedFields.Address !== current.Address ||
            parseFloat(updatedFields.Latitude) !== parseFloat(current.Latitude) ||
            parseFloat(updatedFields.Longitude) !== parseFloat(current.Longitude)

        if (!hasChanges) {
            return res.status(200).json({ success: false, message: "No changes detected" })
        }

        if (name && name.trim() !== current.Name) {
            const [conflict] = await pool.query(
                "SELECT * FROM Locations WHERE Name = ? AND LocationsId != ? LIMIT 1",
                [updatedFields.Name, locationId]
            )
            if (conflict.length > 0) {
                return res.status(409).json({ success: false, message: "Location name is already used" })
            }
        }

        await pool.query(
            "UPDATE Locations SET Name = ?, Address = ?, Latitude = ?, Longitude = ? WHERE LocationsId = ?",
            [updatedFields.Name, updatedFields.Address, updatedFields.Latitude, updatedFields.Longitude, locationId]
        )

        return res.status(200).json({ success: true, location: { id: locationId, ...updatedFields } })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const deleteLocation = async (req, res) => {
    try {
        const { locationId } = req.body

        if (!locationId) {
            return res.status(400).json({ success: false, message: "Location ID is required" })
        }

        const [location] = await pool.query("SELECT * FROM Locations WHERE LocationsId = ? LIMIT 1", [locationId])
        if (location.length === 0) {
            return res.status(404).json({ success: false, message: "Location not found" })
        }

        await pool.query("DELETE FROM Locations WHERE LocationsId = ?", [locationId])

        return res.status(200).json({ success: true, message: "Location deleted successfully" })

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}

export const getSingleLocation = async (req, res) => {
    try {
        const locationId = req.params.id || req.query.locationId || req.body?.locationId

        if (!locationId) {
            return res.status(400).json({ success: false, message: "Location ID is required" })
        }

        const [location] = await pool.query("SELECT * FROM Locations WHERE LocationsId = ? LIMIT 1", [locationId])

        if (location.length == 0) {
            return res.status(404).json({ success: false, message: "Location not found" })
        }

        res.status(200).json({ success: true, location: {...location[0]}})
    } catch (error) {
        console.log(error)
        res.status(500).json({ success: false, message: "Internal server error" })
    }
}