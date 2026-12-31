import api from "../../../lib/api";

export type PresenceStatus = "ONLINE" | "AWAY" | "ABSENT" | "OFFLINE";

export interface UserPresence {
  user_id: string;
  full_name: string;
  nickname: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "SALES";
  is_active: boolean;
  status: PresenceStatus;
  last_activity_at: string | null;
  last_heartbeat_at: string | null;
  online_seconds: number;
  away_seconds: number;
  absent_seconds: number;
  sessions_count: number;
}

export interface PresenceOverview {
  activity_date: string;
  online_count: number;
  away_count: number;
  absent_count: number;
  offline_count: number;
  users: UserPresence[];
}

const userActivityService = {
  async heartbeat(hasInteraction: boolean): Promise<void> {
    await api.post("/presence/heartbeat", {
      has_interaction: hasInteraction,
    });
  },

  async getOverview(activityDate: string): Promise<PresenceOverview> {
    const response = await api.get<PresenceOverview>("/presence/overview", {
      params: { activity_date: activityDate },
    });
    return response.data;
  },
};

export default userActivityService;
