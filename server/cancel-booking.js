export function parseLocalDateTime(dateStr, timeStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function hasBookingStarted(booking, now = new Date()) {
  return parseLocalDateTime(booking.date, booking.startTime) <= now;
}

export function cancelBooking(db, bookingId, scope = 'single', now = new Date()) {
  const existing = db
    .prepare('SELECT id, status, series_id AS seriesId, date, start_time AS startTime FROM bookings WHERE id = ?')
    .get(bookingId);
  if (!existing) {
    return {status: 404, body: {error: 'Không tìm thấy lịch đặt'}};
  }

  let cancelledIds = [];
  if (scope === 'following' && existing.seriesId) {
    const candidates = db
      .prepare(
        "SELECT id, date, start_time AS startTime FROM bookings WHERE series_id = ? AND date >= ? AND status = 'booked' ORDER BY date ASC, start_time ASC, id ASC",
      )
      .all(existing.seriesId, existing.date);
    const cancellable = candidates.filter((row) => !hasBookingStarted(row, now));
    if (candidates.length > 0 && cancellable.length === 0) {
      return {status: 409, body: {error: 'Không thể hủy lịch đã bắt đầu hoặc đã qua'}};
    }
    cancelledIds = cancellable.map((row) => row.id);
    if (cancelledIds.length > 0) {
      const cancelStmt = db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?");
      for (const id of cancelledIds) {
        cancelStmt.run(id);
      }
    }
  } else if (existing.status === 'booked') {
    if (hasBookingStarted(existing, now)) {
      return {status: 409, body: {error: 'Không thể hủy lịch đã bắt đầu hoặc đã qua'}};
    }
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
    cancelledIds = [bookingId];
  }

  return {status: 200, body: {ok: true, id: bookingId, status: 'cancelled', cancelledIds}};
}
