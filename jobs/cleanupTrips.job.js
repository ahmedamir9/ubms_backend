import cron from 'node-cron'
import pool from '../config/db.js'

/**
 * يلغي الرحلات التي انتهى وقت وصولها المتوقع ولا تزال Scheduled
 * يعمل كل 15 دقيقة
 */
const autoCancelExpiredTrips = async () => {
    try {
        // الرحلات التي انتهى وقت وصولها المتوقع ولا تزال مجدولة (لم يبدأها السائق)
        const [expired] = await pool.query(`
            SELECT TripId FROM Trips
            WHERE Status = 'Scheduled'
            AND ExpectedArrivalTime < NOW()
        `)

        if (expired.length === 0) return

        const tripIds = expired.map(t => t.TripId)

        // ألغِ الحجوزات المرتبطة
        await pool.query(
            `UPDATE Bookings SET Status = 'Cancelled' WHERE TripId IN (?) AND Status = 'Confirmed'`,
            [tripIds]
        )

        // ألغِ الرحلات نفسها
        await pool.query(
            `UPDATE Trips SET Status = 'Cancelled' WHERE TripId IN (?)`,
            [tripIds]
        )

        console.log(`[auto-cancel] Cancelled ${tripIds.length} expired scheduled trip(s): IDs ${tripIds.join(', ')}`)
    } catch (error) {
        console.error('[auto-cancel] Failed:', error)
    }
}

/**
 * يحذف الرحلات المكتملة منذ أكثر من 7 أيام
 * يعمل يومياً الساعة 2 صباحاً
 */
const autoDeleteCompletedTrips = async () => {
    console.log('Running auto-delete job for completed trips...')
    try {
        const [expiredTrips] = await pool.query(`
            SELECT TripId FROM Trips
            WHERE Status = 'Completed'
            AND CompletedAt IS NOT NULL
            AND CompletedAt <= DATE_SUB(NOW(), INTERVAL 7 DAY)
        `)

        if (expiredTrips.length === 0) {
            console.log('No completed trips to delete.')
            return
        }

        const tripIds = expiredTrips.map(t => t.TripId)

        const [bookingsResult] = await pool.query(
            `DELETE FROM Bookings WHERE TripId IN (?)`,
            [tripIds]
        )
        console.log(`Auto-deleted ${bookingsResult.affectedRows} booking(s) linked to expired trips.`)

        const [tripsResult] = await pool.query(
            `DELETE FROM Trips WHERE TripId IN (?)`,
            [tripIds]
        )
        console.log(`Auto-deleted ${tripsResult.affectedRows} completed trip(s).`)

    } catch (error) {
        console.error('Cleanup job failed:', error)
    }
}

export const startCleanupJob = () => {
    // إلغاء تلقائي للرحلات المنتهية كل 15 دقيقة
    cron.schedule('*/15 * * * *', autoCancelExpiredTrips)
    console.log('Auto-cancel job scheduled (runs every 15 minutes)')

    // حذف الرحلات المكتملة يومياً الساعة 2 صباحاً
    cron.schedule('0 2 * * *', autoDeleteCompletedTrips)
    console.log('Trip cleanup job scheduled (runs daily at 2:00 AM)')

    // شغّل مرة فور بدء السيرفر
    autoCancelExpiredTrips()
}
