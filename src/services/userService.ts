//services/userService.ts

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

export const userService = {
  getAll: async (): Promise<ApiUser[]> => {
    const res = await api.get<ApiResponse<ApiUser[]>>("/users");
    return res.data;
  },

  getOne: async (id: number | string): Promise<ApiUser> => {
    const res = await api.get<ApiResponse<ApiUser>>(`/users/${id}`);
    return res.data;
  },
};
