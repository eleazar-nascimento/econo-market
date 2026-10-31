const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo Config Plugin para corrigir a compilação Java do @nozbe/watermelondb
 * no Android com Expo SDK 58 / Gradle 9.4+ / AGP 8.x+.
 *
 * NOTA IMPORTANTE SOBRE GRADLE 9.4 (Expo SDK 58):
 * Não devemos usar blocos afterEvaluate no android/build.gradle,
 * pois no Gradle 9.4 os subprojetos já estão avaliados naquele ponto e o Gradle lança:
 * `Cannot run Project.afterEvaluate(Closure) when the project is already evaluated.`
 *
 * Em vez disso, aplicamos o patch diretamente nos 2 arquivos Java do WatermelonDB
 * (`WMDatabaseDriver.java` e `WMDatabaseBridge.java`) substituindo `if (BuildConfig.DEBUG)`
 * por `if (false)`, sem alterar nenhum script Gradle.
 */
function withWatermelonDBAndroidFix(config) {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.projectRoot;
      const androidDir = path.join(
        projectRoot,
        'node_modules/@nozbe/watermelondb/native/android'
      );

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

      return config;
    },
  ]);
}

module.exports = withWatermelonDBAndroidFix;
