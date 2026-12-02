import type { ApiDriverSummary } from '@pedidos-ya/shared';

import { query } from '../db/pool';

interface DriverSummaryRow extends Omit<ApiDriverSummary, 'updated_at'> {
  updated_at: Date | null;
}

export async function listDrivers(): Promise<ApiDriverSummary[]> {
  const result = await query<DriverSummaryRow>(
    `select
       u.id,
       u.full_name,
       u.phone,
       dp.vehicle_type,
       dp.license_plate,
       dp.is_online,
       st_y(dp.current_location::geometry) as latitude,
       st_x(dp.current_location::geometry) as longitude,
       dp.updated_at
     from driver_profiles dp
     join users u on u.id = dp.user_id
     order by u.full_name asc`,
  );

  return result.rows.map((row) => ({
    ...row,
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
  }));
}

export interface DriverLocation {
  latitude: number;
  longitude: number;
  recorded_at: string;
}

interface DriverLocationRow {
  latitude: number;
  longitude: number;
  recorded_at: Date;
}

export async function updateDriverLocation(
  driverId: string,
  input: { latitude: number; longitude: number },
): Promise<DriverLocation | null> {
  const result = await query<DriverLocationRow>(
    `update driver_profiles
        set current_location = st_setsrid(st_makepoint($2, $1), 4326)::geography
      where user_id = $3
      returning
        st_y(current_location::geometry) as latitude,
        st_x(current_location::geometry) as longitude,
        updated_at as recorded_at`,
    [input.latitude, input.longitude, driverId],
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    recorded_at: new Date(row.recorded_at).toISOString(),
  };
}

export async function findDriverLocation(driverId: string): Promise<DriverLocation | null> {
  const result = await query<DriverLocationRow>(
    `select
       st_y(current_location::geometry) as latitude,
       st_x(current_location::geometry) as longitude,
       updated_at as recorded_at
     from driver_profiles
     where user_id = $1
       and current_location is not null`,
    [driverId],
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    recorded_at: new Date(row.recorded_at).toISOString(),
  };
}
