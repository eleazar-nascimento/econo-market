const { withProjectBuildGradle } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo Config Plugin para corrigir a compilação Java do @nozbe/watermelondb
 * no Android com Expo SDK 58 / Gradle 9.4+ / AGP 8.x+.
 */
function withWatermelonDBAndroidFix(config) {
  return withProjectBuildGradle(config, (config) => {
    const projectRoot = config.modRequest.projectRoot;

    // 1. Aplica o patch diretamente nos arquivos em node_modules/@nozbe/watermelondb
    const androidDir = path.join(
      projectRoot,
      'node_modules/@nozbe/watermelondb/native/android'
    );

    const buildGradlePath = path.join(androidDir, 'build.gradle');
    if (fs.existsSync(buildGradlePath)) {
      let gradleContent = fs.readFileSync(buildGradlePath, 'utf-8');
      if (!gradleContent.includes('buildFeatures')) {
        gradleContent = gradleContent.replace(
          'android {',
          'android {\n    buildFeatures {\n        buildConfig true\n    }'
        );
        fs.writeFileSync(buildGradlePath, gradleContent, 'utf-8');
      }
    }

    const javaFiles = [
      path.join(
        androidDir,
        'src/main/java/com/nozbe/watermelondb/WMDatabaseDriver.java'
      ),
      path.join(
        androidDir,
        'src/main/java/com/nozbe/watermelondb/WMDatabaseBridge.java'
      ),
    ];

    for (const javaFile of javaFiles) {
      if (fs.existsSync(javaFile)) {
        const content = fs.readFileSync(javaFile, 'utf-8');
        if (content.includes('BuildConfig.DEBUG')) {
          const patched = content.replace(
            /if\s*\(\s*BuildConfig\.DEBUG\s*\)/g,
            'if (false /* patched for AGP 8+/Gradle 9 BuildConfig compatibility */)'
          );
          fs.writeFileSync(javaFile, patched, 'utf-8');
        }
      }
    }

    // 2. Injeta subprojects hook no android/build.gradle raiz para garantir buildConfig = true
    if (
      config.modResults.language === 'groovy' &&
      !config.modResults.contents.includes('nozbe_watermelondb_buildconfig_fix')
    ) {
      config.modResults.contents += `
// [nozbe_watermelondb_buildconfig_fix] Garante geração de BuildConfig no AGP 8+/9+
subprojects { subproject ->
    afterEvaluate {
        if (subproject.name == 'nozbe_watermelondb' && subproject.hasProperty('android')) {
            subproject.android.buildFeatures.buildConfig = true
        }
    }
}
`;
    }

    return config;
  });
}

module.exports = withWatermelonDBAndroidFix;

