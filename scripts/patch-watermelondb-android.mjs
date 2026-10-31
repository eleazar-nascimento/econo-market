#!/usr/bin/env node
/**
 * Patch automático para @nozbe/watermelondb no Android (Expo SDK 58 / Gradle 9.4 / AGP 8.x+)
 *
 * Substitui as 3 únicas ocorrências de `if (BuildConfig.DEBUG)` em:
 *   - WMDatabaseDriver.java (linha 63)
 *   - WMDatabaseBridge.java (linhas 257 e 276)
 * por `if (false)`, sem modificar nenhum `build.gradle` (evitando conflitos com `afterEvaluate`
 * ou propriedades DSL removidas no Gradle 9.4 / AGP 9).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export function applyWatermelonDBAndroidPatch(projectRoot = ROOT_DIR) {
  const androidDir = path.join(
    projectRoot,
    'node_modules/@nozbe/watermelondb/native/android'
  );

  if (!fs.existsSync(androidDir)) {
    return;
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
