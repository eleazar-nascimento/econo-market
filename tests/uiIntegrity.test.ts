import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');

function getAllTsxFiles(dirPath: string): string[] {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllTsxFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
      files.push(fullPath);
    }
  }
  return files;
}

describe('UI & Arquitetura Mobile - Guardrails React 19.3 + Expo 58', () => {
  const appFiles = getAllTsxFiles(path.join(PROJECT_ROOT, 'app'));
  const srcFiles = getAllTsxFiles(path.join(PROJECT_ROOT, 'src'));
  const allCodeFiles = [...appFiles, ...srcFiles];

  it('nenhum arquivo .tsx/.ts deve conter tags HTML web (<div>, <span>, <p>, <button>)', () => {
    const htmlTagRegex = /<(div|span|p|button|section|article|header|footer)(\s|>|\/)/g;

    for (const file of allCodeFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      const matches = content.match(htmlTagRegex);
      assert.equal(
        matches,
        null,
        `Tag HTML inválida encontrada em ${path.relative(PROJECT_ROOT, file)}: ${matches?.join(', ')}`
      );
    }
  });

  it('nenhum arquivo .tsx deve usar className (evita bug do react-native-css-interop no React 19.3)', () => {
    for (const file of allCodeFiles) {
      const content = fs.readFileSync(file, 'utf-8');
      const hasClassName = /\bclassName\s*=/.test(content);
      assert.equal(
        hasClassName,
        false,
        `Propriedade className encontrada em ${path.relative(PROJECT_ROOT, file)}. Use style={{ ... }} nativo.`
      );
    }
  });

  it('todas as rotas obrigatórias do Expo Router devem existir e exportar default function', () => {
    const requiredRoutes = [
      'app/_layout.tsx',
      'app/(tabs)/_layout.tsx',
      'app/(tabs)/index.tsx',
      'app/(tabs)/comparison.tsx',
      'app/(tabs)/scanner.tsx',
      'app/(tabs)/history.tsx',
      'app/purchase-detail.tsx',
      'app/scan-review.tsx',
    ];

    for (const route of requiredRoutes) {
      const fullPath = path.join(PROJECT_ROOT, route);
      assert.ok(fs.existsSync(fullPath), `Rota obrigatória ausente: ${route}`);
      const content = fs.readFileSync(fullPath, 'utf-8');
      assert.match(
        content,
        /export\s+default\s+function/,
        `A rota ${route} deve exportar um componente default function`
      );
    }
  });

  it('o schema do WatermelonDB deve definir as 5 tabelas core do aplicativo', () => {
    const schemaPath = path.join(PROJECT_ROOT, 'src/database/schema.ts');
    const content = fs.readFileSync(schemaPath, 'utf-8');

    const requiredTables = [
      'products',
      'shopping_lists',
      'shopping_items',
      'purchases',
      'purchase_items',
    ];

    for (const table of requiredTables) {
      assert.ok(
        content.includes(`name: '${table}'`),
        `Tabela '${table}' ausente no schema do WatermelonDB`
      );
    }
  });

  it('o patch Android do WatermelonDB (BuildConfig AGP 8+/Gradle 9) deve estar ativo no app.json e node_modules', () => {
    const appJsonPath = path.join(PROJECT_ROOT, 'app.json');
    const appJson = fs.readFileSync(appJsonPath, 'utf-8');
    assert.ok(
      appJson.includes('./plugins/withWatermelonDBAndroidFix'),
      'O plugin ./plugins/withWatermelonDBAndroidFix deve estar registrado em app.json'
    );

    const wmdbBuildGradle = path.join(
      PROJECT_ROOT,
      'node_modules/@nozbe/watermelondb/native/android/build.gradle'
    );
    if (fs.existsSync(wmdbBuildGradle)) {
      const gradleContent = fs.readFileSync(wmdbBuildGradle, 'utf-8');
      assert.ok(
        gradleContent.includes('buildConfig true'),
        'build.gradle do WatermelonDB deve ter buildFeatures { buildConfig true }'
      );
    }

    const driverJava = path.join(
      PROJECT_ROOT,
      'node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/WMDatabaseDriver.java'
    );
    if (fs.existsSync(driverJava)) {
      const javaContent = fs.readFileSync(driverJava, 'utf-8');
      assert.equal(
        javaContent.includes('BuildConfig.DEBUG'),
        false,
        'WMDatabaseDriver.java não deve conter referência crua a BuildConfig.DEBUG'
      );
    }
  });

  it('os assets oficiais de Ícone, Adaptive Icon e Splash de Carregamento (1024x1024) devem existir e estar configurados no app.json', () => {
    const requiredAssets = [
      'assets/icon.png',
      'assets/splash.png',
      'assets/adaptive-icon.png',
      'public/icon.svg',
      'public/splash.svg',
      'public/favicon.svg',
    ];

    for (const asset of requiredAssets) {
      const assetPath = path.join(PROJECT_ROOT, asset);
      assert.ok(fs.existsSync(assetPath), `Asset obrigatório ausente: ${asset}`);
      const stat = fs.statSync(assetPath);
      assert.ok(stat.size > 500, `Asset ${asset} parece estar vazio`);
    }

    const appJson = JSON.parse(
      fs.readFileSync(path.join(PROJECT_ROOT, 'app.json'), 'utf-8')
    );
    assert.equal(appJson.expo.icon, './assets/icon.png');
    assert.equal(appJson.expo.splash.image, './assets/splash.png');
    assert.equal(appJson.expo.splash.backgroundColor, '#F8FAFC');
    assert.equal(
      appJson.expo.android.adaptiveIcon.foregroundImage,
      './assets/adaptive-icon.png'
    );
    assert.equal(appJson.expo.android.adaptiveIcon.backgroundColor, '#059669');
  });
});
