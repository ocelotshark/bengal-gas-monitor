// Extends app.json. BUILD_NUMBER is set by the GitHub build so every APK can
// install over the previous one (Android requires the version code to go up).
module.exports = ({ config }) => {
  const build = Number(process.env.BUILD_NUMBER || 1);
  return {
    ...config,
    version: `1.0.${build}`,
    android: { ...config.android, versionCode: build },
  };
};
