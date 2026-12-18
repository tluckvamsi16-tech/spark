/**
 * Config plugin: sign Android release builds with YOUR permanent upload key.
 *
 * Android only installs an update over an existing app when both builds
 * have the same package name AND are signed with the same key. The key is
 * never stored in this repository: GitHub Actions decodes it from a secret
 * and passes its location and passwords in environment variables.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING_BLOCK = `
        release {
            if (System.getenv("SPARK_KEYSTORE_PATH")) {
                storeFile file(System.getenv("SPARK_KEYSTORE_PATH"))
                storePassword System.getenv("SPARK_KEYSTORE_PASSWORD")
                keyAlias System.getenv("SPARK_KEY_ALIAS")
                keyPassword System.getenv("SPARK_KEY_PASSWORD")
            }
        }`;

function applySigning(gradle) {
  if (gradle.includes('SPARK_KEYSTORE_PATH')) return gradle;
  let out = gradle.replace(/signingConfigs\s*\{/, (m) => `${m}${SIGNING_BLOCK}`);
  // Point the release build type at the release signing config.
  out = out.replace(
    /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
    `$1signingConfig System.getenv("SPARK_KEYSTORE_PATH") ? signingConfigs.release : signingConfigs.debug`,
  );
  if (out === gradle || !out.includes('signingConfigs.release')) {
    throw new Error('withReleaseSigning: could not find signingConfigs/buildTypes in app/build.gradle');
  }
  return out;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = applySigning(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.applySigning = applySigning;
