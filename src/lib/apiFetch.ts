// fetch() for our own API that survives the 15 minute access token expiry:
// on a 401 it refreshes the tokens once and retries the original request.

let refreshing: Promise<boolean> | null = null;

// The refresh token rotates on every use, so parallel 401s must share
// one refresh call instead of each sending their own.
function refreshTokens(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch("/api/auth/refresh", { method: "POST", credentials: "include" })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const options: RequestInit = { ...init, credentials: "include" };
  const res = await fetch(input, options);

  if (res.status !== 401) {
    return res;
  }

  if (await refreshTokens()) {
    return fetch(input, options);
  }

  return res;
}
