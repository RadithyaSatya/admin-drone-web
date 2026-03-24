export type User = {
  id: number
  email: string
  username: string
  dob: string | null
  phone: string | null
  pilot_cert: string | null
  created_at: string
}

export type PaginatedUsersResponse = {
  page: number
  limit: number
  total: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
  next_page: number | null
  prev_page: number | null
  items: User[]
}
