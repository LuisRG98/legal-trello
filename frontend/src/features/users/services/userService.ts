
import api from "../../../lib/api";
import type { Assignee, UserRole } from "../types/user.types";

export interface ManagedUser {
  id: string;
  full_name: string;
  email: string;
  nickname: string;
  role: UserRole;
  is_active: boolean;
}

export interface SalesAgent {
  id: string;
  full_name: string;
  nickname: string;
  email: string;
}

export interface CreateUserPayload {
  full_name: string;
  email: string;
  nickname: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserProfilePayload {
  full_name: string;
  email: string;
  nickname: string;
}

export interface UpdateUserRolePayload {
  role: UserRole;
}

export interface UpdateUserStatusPayload {
  is_active: boolean;
}

export const userService = {
  async getUsers(): Promise<ManagedUser[]> {
    const response = await api.get<ManagedUser[]>("/users");
    return response.data;
  },

  async getSalesUsers(): Promise<SalesAgent[]> {
    const response = await api.get<SalesAgent[]>("/users/sales");
    return response.data;
  },

  // Users available for individual reports:
  // SALES, MANAGER and ADMIN.
  async getReportAgents(): Promise<Assignee[]> {
    const response = await api.get<Assignee[]>(
      "/users/report-agents",
    );
    return response.data;
  },

  async getAssignees(
    search: string,
    limit = 10,
  ): Promise<Assignee[]> {
    const response = await api.get<Assignee[]>("/users/assignees", {
      params: { search, limit },
    });

    return response.data;
  },

  async createUser(
    payload: CreateUserPayload,
  ): Promise<ManagedUser> {
    const response = await api.post<ManagedUser>("/users", payload);
    return response.data;
  },

  async updateProfile(
    userId: string,
    payload: UpdateUserProfilePayload,
  ): Promise<ManagedUser> {
    const response = await api.patch<ManagedUser>(
      `/users/${userId}/profile`,
      payload,
    );
    return response.data;
  },

  async resetPassword(userId: string): Promise<{
    message: string;
    temporary_password: string;
    expires_in_minutes: number;
  }> {
    const response = await api.post<{
      message: string;
      temporary_password: string;
      expires_in_minutes: number;
    }>(`/users/${userId}/password-reset/manual`);

    return response.data;
  },

  async updateRole(
    userId: string,
    payload: UpdateUserRolePayload,
  ): Promise<ManagedUser> {
    const response = await api.patch<ManagedUser>(
      `/users/${userId}/role`,
      payload,
    );
    return response.data;
  },

  async deleteUser(userId: string): Promise<ManagedUser> {
    const response = await api.delete<ManagedUser>(`/users/${userId}`);
    return response.data;
  },

  async updateStatus(
    userId: string,
    payload: UpdateUserStatusPayload,
  ): Promise<ManagedUser> {
    const response = await api.patch<ManagedUser>(
      `/users/${userId}/status`,
      payload,
    );
    return response.data;
  },
};
