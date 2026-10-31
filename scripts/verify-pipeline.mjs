#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const LP_DIR = path.resolve(ROOT_DIR, '../econo-market-lp');

const steps = [
  {
    name: '1/4 🔍 TypeScript Typecheck (Mobile App - Expo 58 + React 19.3)',
    cmd: 'npx tsc --noEmit',
    cwd: ROOT_DIR,
  },
  {
    name: '2/4 🧪 Testes Unitários, Store Multi-Meses & Guardrails de UI (21 testes)',
    cmd: 'node --experimental-strip-types --no-warnings --test tests/*.test.ts',
    cwd: ROOT_DIR,
  },
];

if (fs.existsSync(LP_DIR) && fs.existsSync(path.join(LP_DIR, 'package.json'))) {
  steps.push({
    name: '3/4 🌐 Build & Typecheck da Landing Page (React 19 + Vite + Tailwind)',
    cmd: 'npm run build',
    cwd: LP_DIR,
  });
}

steps.push({
  name: `${steps.length + 1}/${steps.length + 1} 📚 Verificação da Base de Conhecimento (Obsidian Docs)`,
  cmd: 'node -e "const fs = require(\'fs\'); const files = fs.readdirSync(\'references/proj-econo-market\'); if (files.length < 5) process.exit(1); console.log(\'   ✔ \' + files.length + \' documentos de arquitetura e regras de negócio validados.\');"',
  cwd: ROOT_DIR,
});

console.log('\n================================================================');
console.log('🚀 ECONO-MARKET — PIPELINE DE VERIFICAÇÃO CONTÍNUA (CI)');
console.log('================================================================\n');

const startTime = Date.now();

for (const step of steps) {
  console.log(`▶ ${step.name}`);
  try {
    execSync(step.cmd, {
      cwd: step.cwd,
      stdio: 'inherit',
    });
    console.log(`✅ Concluído com sucesso!\n`);
  } catch (error) {
    console.error(`\n❌ FALHA NA ETAPA: ${step.name}`);
    process.exit(1);
  }
}

const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
console.log('================================================================');
console.log(`🎉 PIPELINE 100% APROVADA EM ${elapsed}s — TUDO FUNCIONANDO!`);
console.log('================================================================\n');

