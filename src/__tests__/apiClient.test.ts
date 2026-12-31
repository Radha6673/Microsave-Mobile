import { ApiError, apiRequest, isRouteUnavailableError } from "@/lib/api/client";
import { DEFAULT_API_BASE_URL, getApiBaseUrl, setApiBaseUrl } from "@/lib/config";
import { tokenStorage } from "@/lib/storage";

jest.mock("@/lib/storage", () => ({
  tokenStorage: {
    getAccessToken: jest.fn(),
    getRefreshToken: jest.fn(),
    saveSession: jest.fn(),
    clearSession: jest.fn(),
  },
}));

describe("apiRequest client", () => {
  const mockedStorage = tokenStorage as jest.Mocked<typeof tokenStorage>;

  beforeEach(() => {
    jest.resetAllMocks();
    setApiBaseUrl(DEFAULT_API_BASE_URL);
  });

  test("attaches Bearer token and parses JSON response", async () => {
    mockedStorage.getAccessToken.mockResolvedValue("access-123");
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ totalSaved: 810 }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiRequest<{ totalSaved: number }>("/dashboard");
    expect(res.totalSaved).toBe(810);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/dashboard$/),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer access-123",
        }),
      })
    );
  });

  test("refreshes token once on 401 and retries original request", async () => {
    mockedStorage.getAccessToken
      .mockResolvedValueOnce("expired-token")
      .mockResolvedValueOnce("fresh-token");
    mockedStorage.getRefreshToken.mockResolvedValue("refresh-abc");

    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({ error: { code: "UNAUTHORIZED", message: "Expired" } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          accessToken: "fresh-token",
          refreshToken: "refresh-new",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ ok: true }),
      });

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiRequest<{ ok: boolean }>("/me");
    expect(res.ok).toBe(true);
    expect(mockedStorage.saveSession).toHaveBeenCalledWith(
      "fresh-token",
      "refresh-new",
      undefined
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test("throws ApiError and detects 404 route unavailability", async () => {
    mockedStorage.getAccessToken.mockResolvedValue("access-123");
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      text: async () =>
        JSON.stringify({
          error: { code: "NOT_FOUND", message: "Route not found" },
        }),
    }) as unknown as typeof fetch;

    await expect(apiRequest("/roundups/config")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Route not found",
    });

    const err = new ApiError(404, "NOT_FOUND", "Route not found");
    expect(isRouteUnavailableError(err)).toBe(true);
    expect(isRouteUnavailableError(new Error("other"))).toBe(false);
  });

  test("uses runtime-switched local backend URL and resets cleanly", async () => {
    setApiBaseUrl("http://192.168.1.25:4000/api/");
    expect(getApiBaseUrl()).toBe("http://192.168.1.25:4000/api");

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ status: "ok" }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await apiRequest("/health", { auth: false });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://192.168.1.25:4000/api/health",
      expect.any(Object)
    );

    setApiBaseUrl(null);
    expect(getApiBaseUrl()).toBe(DEFAULT_API_BASE_URL);
  });
});
