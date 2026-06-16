import { API_BASE_URL } from "@/lib/config";

export type SystemStatus = {
  status: string;
  uptime_seconds: number;
  checks: Record<string, string>;
};

export async function getSystemStatus(): Promise<SystemStatus> {
  const res = await fetch(`${API_BASE_URL}/monitoring/status`);
  if (!res.ok) throw new Error("Failed to load status");
  return (await res.json()) as SystemStatus;
}
