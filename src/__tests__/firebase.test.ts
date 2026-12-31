import {
  getEmailLinkContinueUrl,
  getFirebaseConfig,
  getGoogleClientIds,
  isFirebaseConfigured,
} from "@/lib/firebase";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe("firebase auth configuration helpers", () => {
  test("isFirebaseConfigured returns false when required keys are missing", () => {
    expect(
      isFirebaseConfigured({
        apiKey: "",
        authDomain: "",
        projectId: "",
        appId: "",
      })
    ).toBe(false);
  });

  test("isFirebaseConfigured returns true when all required keys exist", () => {
    const cfg = getFirebaseConfig({
      apiKey: "AIzaTestKey",
      authDomain: "microsave.firebaseapp.com",
      projectId: "microsave",
      appId: "1:123:web:abc",
    });

    expect(isFirebaseConfigured(cfg)).toBe(true);
    expect(cfg.projectId).toBe("microsave");
  });

  test("resolves Google OAuth client IDs and continue URL", () => {
    const ids = getGoogleClientIds({
      webClientId: "web-id.apps.googleusercontent.com",
      androidClientId: "android-id.apps.googleusercontent.com",
    });

    expect(ids.webClientId).toBe("web-id.apps.googleusercontent.com");
    expect(ids.androidClientId).toBe("android-id.apps.googleusercontent.com");
    expect(
      getEmailLinkContinueUrl("https://microsave.app/auth-callback")
    ).toBe("https://microsave.app/auth-callback");
  });
});
