/**
 * Database client for Cloudflare D1
 * Provides type-safe queries for the calendly clone
 */

import type { Admin, CreateAdminData, UpdateAdminData } from '@/types/admin';
import type {
  Availability,
  CreateAvailabilityData,
  BookingSettings,
  CreateBookingSettingsData,
} from '@/types/availability';
import type { Booking, CreateBookingData } from '@/types/booking';
import type {
  BookingConfig,
  CreateBookingConfigData,
  UpdateBookingConfigData,
} from '@/types/booking-config';

// D1Database type is globally available from cloudflare-env.d.ts

/**
 * Admin queries
 */
export class AdminDB {
  constructor(private db: D1Database) {}

  async getAdmin(): Promise<Admin | null> {
    const result = await this.db
      .prepare('SELECT * FROM admin LIMIT 1')
      .first<Admin>();
    return result || null;
  }

  async getAdminByGoogleId(googleId: string): Promise<Admin | null> {
    const result = await this.db
      .prepare('SELECT * FROM admin WHERE google_id = ?')
      .bind(googleId)
      .first<Admin>();
    return result || null;
  }

  async createAdmin(data: CreateAdminData): Promise<Admin> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `INSERT INTO admin (
          google_id, email, name, refresh_token, access_token, 
          token_expires_at, scope, timezone, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *`
      )
      .bind(
        data.google_id,
        data.email,
        data.name,
        data.refresh_token,
        data.access_token,
        data.token_expires_at,
        data.scope,
        data.timezone,
        now,
        now
      )
      .first<Admin>();

    if (!result) {
      throw new Error('Failed to create admin');
    }
    return result;
  }

  async updateAdmin(id: number, data: UpdateAdminData): Promise<Admin> {
    const now = Math.floor(Date.now() / 1000);
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.access_token) {
      fields.push('access_token = ?');
      values.push(data.access_token);
    }
    if (data.refresh_token) {
      fields.push('refresh_token = ?');
      values.push(data.refresh_token);
    }
    if (data.token_expires_at) {
      fields.push('token_expires_at = ?');
      values.push(data.token_expires_at);
    }
    if (data.timezone) {
      fields.push('timezone = ?');
      values.push(data.timezone);
    }
    if (data.name) {
      fields.push('name = ?');
      values.push(data.name);
    }

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    const result = await this.db
      .prepare(`UPDATE admin SET ${fields.join(', ')} WHERE id = ? RETURNING *`)
      .bind(...values)
      .first<Admin>();

    if (!result) {
      throw new Error('Failed to update admin');
    }
    return result;
  }

  async deleteAdmin(id: number): Promise<void> {
    await this.db.prepare('DELETE FROM admin WHERE id = ?').bind(id).run();
  }
}

/**
 * Availability queries
 */
export class AvailabilityDB {
  constructor(private db: D1Database) {}

  async getAvailabilityForAdmin(adminId: number): Promise<Availability[]> {
    const result = await this.db
      .prepare('SELECT * FROM availability WHERE admin_id = ? ORDER BY day_of_week, start_time')
      .bind(adminId)
      .all<Availability>();
    return result.results || [];
  }

  async createAvailability(data: CreateAvailabilityData): Promise<Availability> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `INSERT INTO availability (admin_id, day_of_week, start_time, end_time, created_at)
         VALUES (?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(data.admin_id, data.day_of_week, data.start_time, data.end_time, now)
      .first<Availability>();

    if (!result) {
      throw new Error('Failed to create availability');
    }
    return result;
  }

  async deleteAvailabilityForAdmin(adminId: number): Promise<void> {
    await this.db
      .prepare('DELETE FROM availability WHERE admin_id = ?')
      .bind(adminId)
      .run();
  }

  async bulkCreateAvailability(adminId: number, ranges: CreateAvailabilityData[]): Promise<void> {
    // Delete existing availability first
    await this.deleteAvailabilityForAdmin(adminId);

    // Insert new availability ranges
    const now = Math.floor(Date.now() / 1000);
    const statements = ranges.map((range) =>
      this.db
        .prepare(
          `INSERT INTO availability (admin_id, day_of_week, start_time, end_time, created_at)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(range.admin_id, range.day_of_week, range.start_time, range.end_time, now)
    );

    await this.db.batch(statements);
  }
}

/**
 * Booking settings queries
 */
export class BookingSettingsDB {
  constructor(private db: D1Database) {}

  async getSettingsForAdmin(adminId: number): Promise<BookingSettings | null> {
    const result = await this.db
      .prepare('SELECT * FROM booking_settings WHERE admin_id = ? LIMIT 1')
      .bind(adminId)
      .first<BookingSettings>();
    return result || null;
  }

  async createSettings(data: CreateBookingSettingsData): Promise<BookingSettings> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `INSERT INTO booking_settings (admin_id, slot_duration, created_at, updated_at)
         VALUES (?, ?, ?, ?)
         RETURNING *`
      )
      .bind(data.admin_id, data.slot_duration, now, now)
      .first<BookingSettings>();

    if (!result) {
      throw new Error('Failed to create booking settings');
    }
    return result;
  }

  async updateSettings(adminId: number, slotDuration: 15 | 30 | 60): Promise<BookingSettings> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE booking_settings 
         SET slot_duration = ?, updated_at = ? 
         WHERE admin_id = ?
         RETURNING *`
      )
      .bind(slotDuration, now, adminId)
      .first<BookingSettings>();

    if (!result) {
      throw new Error('Failed to update booking settings');
    }
    return result;
  }
}

/**
 * Bookings queries
 */
export class BookingsDB {
  constructor(private db: D1Database) {}

  async getBookingsForAdmin(adminId: number): Promise<Booking[]> {
    const result = await this.db
      .prepare('SELECT * FROM bookings WHERE admin_id = ? ORDER BY start_time DESC')
      .bind(adminId)
      .all<Booking>();
    return result.results || [];
  }

  async getUpcomingBookings(adminId: number, limit = 10): Promise<Booking[]> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `SELECT * FROM bookings 
         WHERE admin_id = ? AND start_time > ? AND status = 'confirmed'
         ORDER BY start_time ASC
         LIMIT ?`
      )
      .bind(adminId, now, limit)
      .all<Booking>();
    return result.results || [];
  }

  async getBookingById(id: number): Promise<Booking | null> {
    const result = await this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .bind(id)
      .first<Booking>();
    return result || null;
  }

  async createBooking(data: CreateBookingData): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `INSERT INTO bookings (
          admin_id, guest_name, guest_email, start_time, end_time,
          timezone, notes, additional_guests, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *`
      )
      .bind(
        data.admin_id,
        data.guest_name,
        data.guest_email,
        data.start_time,
        data.end_time,
        data.timezone,
        data.notes || null,
        data.additional_guests || null,
        now,
        now
      )
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to create booking');
    }
    return result;
  }

  async updateBookingWithGoogleEventId(id: number, googleEventId: string): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE bookings 
         SET google_event_id = ?, updated_at = ?
         WHERE id = ?
         RETURNING *`
      )
      .bind(googleEventId, now, id)
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to update booking');
    }
    return result;
  }

  async cancelBooking(id: number, reason?: string): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE bookings 
         SET status = 'cancelled', cancellation_reason = ?, updated_at = ?
         WHERE id = ?
         RETURNING *`
      )
      .bind(reason || null, now, id)
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to cancel booking');
    }
    return result;
  }

  /**
   * Get booking by reschedule or cancel token
   */
  async getBookingByToken(token: string, tokenType: 'reschedule' | 'cancel'): Promise<Booking | null> {
    const column = tokenType === 'reschedule' ? 'reschedule_token' : 'cancel_token';
    const result = await this.db
      .prepare(`SELECT * FROM bookings WHERE ${column} = ?`)
      .bind(token)
      .first<Booking>();
    return result || null;
  }

  /**
   * Update booking with generated tokens
   */
  async updateBookingWithTokens(
    id: number,
    rescheduleToken: string,
    cancelToken: string
  ): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE bookings 
         SET reschedule_token = ?, cancel_token = ?, updated_at = ?
         WHERE id = ?
         RETURNING *`
      )
      .bind(rescheduleToken, cancelToken, now, id)
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to update booking tokens');
    }
    return result;
  }

  /**
   * Reschedule booking with new times and reason
   * Generates new tokens for the rescheduled booking
   */
  async updateBookingTimes(
    id: number,
    startTime: number,
    endTime: number,
    reason: string,
    rescheduleToken: string,
    cancelToken: string,
    rescheduledFromId?: number
  ): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE bookings 
         SET start_time = ?, 
             end_time = ?, 
             reschedule_reason = ?,
             reschedule_token = ?,
             cancel_token = ?,
             rescheduled_from_id = ?,
             updated_at = ?
         WHERE id = ?
         RETURNING *`
      )
      .bind(
        startTime,
        endTime,
        reason,
        rescheduleToken,
        cancelToken,
        rescheduledFromId || null,
        now,
        id
      )
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to update booking times');
    }
    return result;
  }

  /**
   * Update booking sync status after syncing with Google Calendar
   */
  async updateBookingSyncStatus(
    id: number,
    syncStatus: 'synced' | 'deleted' | 'declined' | 'error',
    syncMessage: string | null,
    attendeeStatus: string | null,
    eventDeletedAt: number | null
  ): Promise<Booking> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `UPDATE bookings 
         SET sync_status = ?, 
             sync_message = ?, 
             attendee_status = ?,
             event_deleted_at = ?,
             last_synced_at = ?,
             updated_at = ?
         WHERE id = ?
         RETURNING *`
      )
      .bind(
        syncStatus,
        syncMessage,
        attendeeStatus,
        eventDeletedAt,
        now,
        now,
        id
      )
      .first<Booking>();

    if (!result) {
      throw new Error('Failed to update booking sync status');
    }
    return result;
  }
}

/**
 * Booking Configuration queries
 */
export class BookingConfigDB {
  constructor(private db: D1Database) {}

  async getConfig(adminId: number): Promise<BookingConfig | null> {
    const result = await this.db
      .prepare('SELECT * FROM booking_config WHERE admin_id = ?')
      .bind(adminId)
      .first<BookingConfig>();
    return result || null;
  }

  async createConfig(data: CreateBookingConfigData): Promise<BookingConfig> {
    const now = Math.floor(Date.now() / 1000);
    const result = await this.db
      .prepare(
        `INSERT INTO booking_config (
          admin_id, max_days_ahead, min_notice_hours, buffer_time,
          date_range_enabled, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        RETURNING *`
      )
      .bind(
        data.admin_id,
        data.max_days_ahead ?? 21,
        data.min_notice_hours ?? 6,
        data.buffer_time ?? 0,
        data.date_range_enabled ?? 1,
        now,
        now
      )
      .first<BookingConfig>();

    if (!result) {
      throw new Error('Failed to create booking config');
    }
    return result;
  }

  async updateConfig(adminId: number, data: UpdateBookingConfigData): Promise<BookingConfig> {
    const now = Math.floor(Date.now() / 1000);
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.max_days_ahead !== undefined) {
      fields.push('max_days_ahead = ?');
      values.push(data.max_days_ahead);
    }
    if (data.min_notice_hours !== undefined) {
      fields.push('min_notice_hours = ?');
      values.push(data.min_notice_hours);
    }
    if (data.buffer_time !== undefined) {
      fields.push('buffer_time = ?');
      values.push(data.buffer_time);
    }
    if (data.date_range_enabled !== undefined) {
      fields.push('date_range_enabled = ?');
      values.push(data.date_range_enabled);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    fields.push('updated_at = ?');
    values.push(now);
    values.push(adminId);

    const query = `UPDATE booking_config SET ${fields.join(', ')} WHERE admin_id = ? RETURNING *`;
    const result = await this.db
      .prepare(query)
      .bind(...values)
      .first<BookingConfig>();

    if (!result) {
      throw new Error('Failed to update booking config');
    }
    return result;
  }

  async getOrCreateConfig(adminId: number): Promise<BookingConfig> {
    const existing = await this.getConfig(adminId);
    if (existing) {
      return existing;
    }
    return this.createConfig({ admin_id: adminId });
  }
}

/**
 * Main database interface
 */
export function createDB(db: D1Database) {
  return {
    admin: new AdminDB(db),
    availability: new AvailabilityDB(db),
    bookingSettings: new BookingSettingsDB(db),
    bookings: new BookingsDB(db),
    bookingConfig: new BookingConfigDB(db),
  };
}
