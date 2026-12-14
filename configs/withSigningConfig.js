const { withAppBuildGradle } = require("@expo/config-plugins");
const path = require("path");
const fs = require("fs");

module.exports = function withSigningConfig(config) {
  return withAppBuildGradle(config, (config) => {
    let buildGradle = config.modResults.contents;

    const propsPath = path.resolve(__dirname, "keystore.properties");
    if (!fs.existsSync(propsPath)) {
      console.warn("[withSigningConfig] keystore.properties not found, skipping signing config");
      return config;
    }

    const props = {};
    fs.readFileSync(propsPath, "utf8")
      .split("\n")
      .filter((l) => l.trim() && !l.startsWith("#"))
      .forEach((l) => {
        const [k, ...v] = l.split("=");
        props[k.trim()] = v.join("=").trim();
      });

    const keystorePath = path.resolve(__dirname, props.STORE_FILE || "upload-keystore.jks");

    const releaseSigningBlock = `
        release {
            storeFile file("${keystorePath.replace(/\\/g, "/")}")
            storePassword "${props.STORE_PASSWORD || ""}"
            keyAlias "${props.KEY_ALIAS || ""}"
            keyPassword "${props.KEY_PASSWORD || ""}"
        }`;

    // Add release signing config inside the existing signingConfigs block
    if (buildGradle.includes("signingConfigs")) {
      if (!buildGradle.includes("signingConfigs {\n        release") &&
          !buildGradle.match(/signingConfigs\s*\{[^}]*release\s*\{/s)) {
        buildGradle = buildGradle.replace(
          /signingConfigs\s*\{/,
          `signingConfigs {\n${releaseSigningBlock}`
        );
      }
    } else {
      buildGradle = buildGradle.replace(
        /android\s*\{/,
        `android {\n    signingConfigs {\n${releaseSigningBlock}\n    }`
      );
    }

    // Ensure release build type uses signingConfigs.release (not debug)
    buildGradle = buildGradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      "$1signingConfig signingConfigs.release"
    );

    config.modResults.contents = buildGradle;
    return config;
  });
};
