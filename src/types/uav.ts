export interface PaginationResponse<T> {
  page: number
  limit: number
  total: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
  next_page: number | null
  prev_page: number | null
  items: T[]
}

export interface UavStatus {
  battery_percent?: number | null
  is_in_flight?: boolean | null
  is_docked?: boolean | null
  last_heartbeat?: string | null
}

export interface DockingStatus {
  door_open?: boolean | null
  drone_present?: boolean | null
  charging?: boolean | null
  temperature?: number | null
  is_online?: boolean | null
  last_heartbeat?: string | null
}

export interface Docking {
  id: number
  uav_id: number
  name?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  is_primary: boolean
  is_active: boolean
  created_at: string
  status?: DockingStatus | null
}

export interface Uav {
  id: number
  owner_id?: number | null
  serial_number?: string | null
  name?: string | null
  model?: string | null
  firmware_version?: string | null
  camera_spec?: string | null
  image_url?: string | null
  max_range_meter?: number | null
  max_flight_time_min?: number | null
  is_active: boolean
  created_at: string
  status?: UavStatus | null
}

export interface UavDetail extends Uav {
  dockings?: Docking[]
}

export interface UavDropdownItem {
  id: number
  name?: string | null
  camera_spec?: string | null
  primary_docking?: {
    id: number
    name?: string | null
    location_name?: string | null
    latitude?: number | null
    longitude?: number | null
  } | null
}

export interface CreateOrUpdateUavPayload {
  serial_number?: string | null
  name?: string | null
  model?: string | null
  firmware_version?: string | null
  camera_spec?: string | null
  image_url?: string | null
  max_range_meter?: number | null
  max_flight_time_min?: number | null
  is_active?: boolean
}

export interface CreateDockingPayload {
  uav_id: number
  name?: string | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  is_primary?: boolean
  is_active?: boolean
}

export type UpdateDockingPayload = Omit<Partial<CreateDockingPayload>, 'uav_id'>
