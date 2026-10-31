#!/usr/bin/env node
/**
 * Patch automático para @nozbe/watermelondb no Android (Expo SDK 58 / Gradle 9.4 / AGP 8.x+)
 *
 * POR QUE ESTE PATCH É NECESSÁRIO:
 * A partir do Android Gradle Plugin (AGP) 8.0+ / 9.0+ (usado pelo Expo SDK 58 com Gradle 9.4.1),
 * a geração da classe `BuildConfig.java` foi desativada por padrão em módulos de biblioteca
 * (`com.android.library`).
 * O pacote `@nozbe/watermelondb@0.27.1` referencia `if (BuildConfig.DEBUG)` em:
 *   - WMDatabaseDriver.java (linha 63)
 *   - WMDatabaseBridge.java (linhas 257 e 276)
 * sem declarar `buildFeatures { buildConfig true }` no seu `build.gradle`, causando falha na
 * task `:nozbe_watermelondb:compileReleaseJavaWithJavac` durante o build de APK/AAB no EAS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WMDB_ANDROID_DIR = path.join(
  ROOT_DIR,
  'node_modules/@nozbe/watermelondb/native/android'
);

export function applyWatermelonDBAndroidPatch(projectRoot = ROOT_DIR) {
  const androidDir = path.join(
    projectRoot,
    'node_modules/@nozbe/watermelondb/native/android'
  );

  if (!fs.existsSync(androidDir)) {
    console.log(
      'ℹ️ [@nozbe/watermelondb] Diretório Android não encontrado, pulando patch.'
    );
    return;
  }

  // 1. Habilita buildFeatures { buildConfig true } no build.gradle do WatermelonDB
  const buildGradlePath = path.join(androidDir, 'build.gradle');
  if (fs.existsSync(buildGradlePath)) {
    let gradleContent = fs.readFileSync(buildGradlePath, 'utf-8');
    if (!gradleContent.includes('buildFeatures')) {
      gradleContent = gradleContent.replace(
        'android {',
        `android {\n    buildFeatures {\n        buildConfig true\n    }`
      );
      fs.writeFileSync(buildGradlePath, gradleContent, 'utf-8');
      console.log(
        '✔ [@nozbe/watermelondb] Adicionado buildFeatures { buildConfig true } em native/android/build.gradle'
      );
    }
  }

  // 2. Remove dependência direta do símbolo BuildConfig.DEBUG nos arquivos Java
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
        console.log(
          `✔ [@nozbe/watermelondb] Removida referência a BuildConfig.DEBUG em ${path.basename(
            javaFile
          )}`
        );
      }
    }
  }
}

applyWatermelonDBAndroidPatch(ROOT_DIR);

