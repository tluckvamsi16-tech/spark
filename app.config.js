/**
 * Dynamic config layered on app.json.
 *
 * versionCode must increase with every APK you install, or Android refuses
 * the update. GitHub Actions sets SPARK_VERSION_CODE from the workflow run
 * number, so every build is automatically newer than the last.
 */
module.exports = ({ config }) => {
  const versionCode = parseInt(process.env.SPARK_VERSION_CODE || '1', 10);
  return {
    ...config,
    android: { ...config.android, versionCode },
  };
};
