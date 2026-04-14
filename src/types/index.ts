export type UserStatus = "pending" | "approved" | "rejected";

export interface User {
  id: string;
  name: string;
  email: string;
  role: "employee" | "admin";
  status: UserStatus;
  hospitalId?: string | null;
  createdAt?: string;
}

export interface Hospital {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radius: number;
  createdAt?: string;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  hospitalId: string;
  user?: { name?: string; email?: string };
  hospital?: { name?: string };
  photo: string;
  punchInPhoto?: string | null;
  punchOutPhoto?: string | null;
  lat: number;
  lng: number;
  time: string;
  punchInTime?: string | null;
  punchOutTime?: string | null;
  type: "check-in" | "check-out";
  status: "accepted" | "rejected";
  reason?: string | null;
}

export interface LoginResponse {
  token: string;
  user: User;
  message: string;
}
