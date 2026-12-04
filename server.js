import express from 'express'
import 'dotenv/config.js'
import cors from 'cors'
import cookiesParser from 'cookie-parser'
import { startCleanupJob } from './jobs/cleanupTrips.job.js'
import userRouter from "./routes/users.route.js"
import tripRouter from './routes/trip.route.js'
import busesRouter from './routes/buses.route.js'
import locationRouter from './routes/locations.route.js'
import booksRouter from './routes/books.route.js'

const app = express()

const PORT = process.env.PORT

const allowedOrigins = process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map(o => o.trim())
    : ['http://localhost:5173']

app.use(cors({
    origin: (origin, callback) => {
        // السماح بالطلبات بدون origin (Postman, curl) في التطوير
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true)
        } else {
            callback(new Error(`CORS: Origin '${origin}' not allowed`))
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}))

app.use(express.json())
app.use(cookiesParser())

app.use("/api/users", userRouter)
app.use('/api/trips', tripRouter)
app.use("/api/buses", busesRouter)
app.use("/api/locations", locationRouter)
app.use("/api/books", booksRouter)

app.listen(PORT, () => {
    console.log(`Server started on port ${PORT} :)`)
    startCleanupJob()
})