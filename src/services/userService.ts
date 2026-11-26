import { api } from "./api";

export interface ApiUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  from: number;
  to: number;
}

export interface PaginatedUsers {
  users: ApiUser[];
  pagination: PaginationInfo;
}

export const userService = {
  getAll: async (page: number = 1): Promise<PaginatedUsers> => {
    const res = await api.get<ApiResponse<PaginatedUsers>>(`/users?page=${page}`);
    return res.data;
  },

  getOne: async (id: number | string): Promise<ApiUser> => {
    const res = await api.get<ApiResponse<ApiUser>>(`/users/${id}`);
    return res.data;
  },
};