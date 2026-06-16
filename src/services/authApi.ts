import { apiRequest } from "@/services/apiClient";

type TokenResponse = { access_token: string; token_type: string };
type JwtClaims = { sub?: string; dept?: string; roles?: string[] };

function decodeJwt(token: string): JwtClaims {
  const part = token.split(".")[1];
  if (!part) return {};
  return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as JwtClaims;
}

export async function login(username: string, password: string) {
  const res = await apiRequest<TokenResponse>("/auth/login", {
    method: "POST",
    body: { username, password }
  });
  const claims = decodeJwt(res.access_token);
  return {
    accessToken: res.access_token,
    username: claims.sub ?? username,
    department: claims.dept ?? "IT",
    roles: claims.roles ?? ["user"]
  };
}
