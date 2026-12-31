const {
  withAndroidManifest,
  withInfoPlist,
} = require("expo/config-plugins");

const UPI_SCHEMES = ["upi", "tez", "phonepe", "paytmmp", "bhim"];

/**
 * Adds Android <queries> and iOS LSApplicationQueriesSchemes so
 * Linking.canOpenURL / openURL can detect and open installed UPI apps.
 */
function withUpiQueries(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    if (!manifest.queries) {
      manifest.queries = [];
    }

    const existingIntents = manifest.queries.flatMap((q) => q.intent ?? []);
    const existingSchemes = new Set(
      existingIntents.flatMap((intent) =>
        (intent.data ?? []).map((d) => d.$?.["android:scheme"]).filter(Boolean)
      )
    );

    const missingSchemes = UPI_SCHEMES.filter(
      (scheme) => !existingSchemes.has(scheme)
    );

    if (missingSchemes.length > 0) {
      manifest.queries.push({
        intent: missingSchemes.map((scheme) => ({
          action: [{ $: { "android:name": "android.intent.action.VIEW" } }],
          data: [{ $: { "android:scheme": scheme } }],
        })),
      });
    }

    return mod;
  });

  config = withInfoPlist(config, (mod) => {
    const current = Array.isArray(mod.modResults.LSApplicationQueriesSchemes)
      ? mod.modResults.LSApplicationQueriesSchemes
      : [];
    const merged = Array.from(new Set([...current, ...UPI_SCHEMES]));
    mod.modResults.LSApplicationQueriesSchemes = merged;
    return mod;
  });

  return config;
}

module.exports = withUpiQueries;
