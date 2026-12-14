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

    const signingBlock = `
    signingConfigs {
        release {
            storeFile file("${keystorePath.replace(/\\/g, "/")}")
            storePassword "${props.STORE_PASSWORD || ""}"
            keyAlias "${props.KEY_ALIAS || ""}"
            keyPassword "${props.KEY_PASSWORD || ""}"
        }
    }`;

    if (!buildGradle.includes("signingConfigs")) {
      buildGradle = buildGradle.replace(
        /android\s*\{/,
        `android {\n${signingBlock}`
      );
    }

    if (!buildGradle.includes('signingConfig signingConfigs.release')) {
      buildGradle = buildGradle.replace(
        /buildTypes\s*\{[\s\S]*?release\s*\{/,
        (match) => `${match}\n            signingConfig signingConfigs.release`
      );
    }

    config.modResults.contents = buildGradle;
    return config;
  });
};
