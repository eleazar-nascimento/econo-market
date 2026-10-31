---
topic: "EconoMarket — Arquitetura Offline-First com WatermelonDB"
tags:
  - project/econo-market
  - database/watermelondb
  - offline-first
  - sync
  - schema
last_updated: "2026-10-31T00:52:00Z"
---

# 💾 Arquitetura Offline-First & Modelagem WatermelonDB

O EconoMarket utiliza uma estratégia **Offline-First estrita**:
* Toda gravação e leitura ocorre primeiramente no banco local.
* Nenhuma ação do usuário (criar lista, dar check no item, ver comparação) depende de conexão com a internet.
* A estrutura de tabelas foi desenhada para sincronização bidirecional em nuvem no futuro (`created_at`, `updated_at`, IDs em UUID).

---

## 1. Esquema de Tabelas (Schema)

```mermaid
erDiagram
    PRODUCTS ||--o{ PURCHASE_ITEMS : "aparece em"
    PRODUCTS ||--o{ SHOPPING_LIST_ITEMS : "referenciado em"
    SHOPPING_LISTS ||--o{ SHOPPING_LIST_ITEMS : "contém"
    PURCHASES ||--o{ PURCHASE_ITEMS : "contém"

    PRODUCTS {
        string id PK "UUID"
        string name "Nome Canônico"
        string barcode "Código de Barras EAN (opcional)"
        string category "Hortifruti, Limpeza, etc."
        string unit "UN, KG, L, CX"
        number last_price "Último preço registrado"
        number previous_price "Preço anterior para comparação"
        string last_purchased_at "Data ISO"
    }

    SHOPPING_LISTS {
        string id PK "UUID"
        string title "Ex: Compras de Novembro"
        string month_reference "2026-11"
        string status "draft, shopping, completed"
        number estimated_total "Valor estimado"
        number actual_total "Valor final pago"
    }

    SHOPPING_LIST_ITEMS {
        string id PK "UUID"
        string list_id FK
        string product_id FK
        string custom_name "Nome no momento"
        number target_quantity "Qtd planejada"
        number actual_quantity "Qtd no carrinho"
        number estimated_unit_price
        number actual_unit_price
        boolean is_checked "Marcado no carrinho"
    }

    PURCHASES {
        string id PK "UUID"
        string store_name "Nome do Supermercado"
        string purchase_date "Data ISO da compra"
        number total_amount "Valor total pago"
        string origin "manual, qr_nfce, ocr_photo"
        string nfe_access_key "Chave de 44 dígitos (se houver)"
    }

    PURCHASE_ITEMS {
        string id PK "UUID"
        string purchase_id FK
        string product_id FK
        string product_name "Descrição original do cupom"
        number quantity
        string unit
        number unit_price
        number total_price
        number price_change_percent "Calculado vs compra anterior"
    }
```

---

## 2. Estratégia de Sincronização Futura

O WatermelonDB disponibiliza a função nativa:

```typescript
import { synchronize } from '@nozbe/watermelondb/sync';

async function syncWithBackend() {
  await synchronize({
    database,
    pullChanges: async ({ lastPulledAt, schemaVersion, migration }) => {
      const response = await fetch(`/api/sync?last_pulled_at=${lastPulledAt}`);
      const { changes, timestamp } = await response.json();
      return { changes, timestamp };
    },
    pushChanges: async ({ changes, lastPulledAt }) => {
      await fetch('/api/sync', {
        method: 'POST',
        body: JSON.stringify({ changes }),
      });
    },
  });
}
```

Isso garante que, quando adicionarmos autenticação (ex: Supabase, Firebase ou backend próprio), o app já estará 100% compatível sem necessidade de refatorar as telas ou os modelos.

---

## 3. Troubleshooting de Build Android: Erro `cannot find symbol variable BuildConfig` no WatermelonDB

### Sintoma no EAS Build / Gradle (`:nozbe_watermelondb:compileReleaseJavaWithJavac FAILED`)
Durante a geração de APK/AAB no Android com **Expo SDK 58 (Gradle 9.4.1 / Android Gradle Plugin 8.x+ / 9.x)**, o build nativo falha com o seguinte erro:

```text
> Task :nozbe_watermelondb:compileReleaseJavaWithJavac FAILED
.../node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/WMDatabaseDriver.java:63: error: cannot find symbol
        if (BuildConfig.DEBUG) {
            ^
  symbol:   variable BuildConfig
  location: class WMDatabaseDriver
.../node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/WMDatabaseBridge.java:257: error: cannot find symbol
        if (BuildConfig.DEBUG) {
            ^
  symbol:   variable BuildConfig
  location: class WMDatabaseBridge
```

### Por que esse erro acontece? (Causa Raiz)
1. Até o **Android Gradle Plugin (AGP) 7.x**, o Gradle gerava automaticamente a classe `BuildConfig.java` para todos os módulos de biblioteca Android (`com.android.library`) instalados no `node_modules`.
2. A partir do **AGP 8.0+ e Gradle 9.x** (padrão no Expo SDK 58), a Google **desativou a geração de `BuildConfig` por padrão em bibliotecas** (`buildFeatures.buildConfig = false`) para acelerar o tempo de compilação. Além disso, a flag global legada `android.defaults.buildfeatures.buildconfig=true` foi removida no AGP 9.0 / Gradle 9.4.
3. O pacote `@nozbe/watermelondb@0.27.1` não declara `buildFeatures { buildConfig true }` no seu arquivo `native/android/build.gradle`, mas suas classes Java (`WMDatabaseDriver.java` na linha 63 e `WMDatabaseBridge.java` nas linhas 257 e 276) tentam ler `if (BuildConfig.DEBUG)`.

### Solução Definitiva Implementada no Projeto (Dupla Camada sem `afterEvaluate`)
> [!WARNING]
> **Armadilha do Gradle 9.4 (Expo SDK 58):** Não adicione blocos `subprojects { afterEvaluate { ... } }` no final do `android/build.gradle` via `withProjectBuildGradle`. No Gradle 9.4, os subprojetos já foram avaliados nesse estágio do ciclo de vida e o build falha com:
> `Cannot run Project.afterEvaluate(Closure) when the project is already evaluated.`

Para garantir que o erro nunca ocorra nem localmente nem nos servidores remotos do **EAS Build**, implementamos duas camadas automáticas que atuam **diretamente nos arquivos `.java`** sem tocar no ciclo de avaliação do Gradle:

1. **Script de `postinstall` ([`scripts/patch-watermelondb-android.mjs`](file:///Volumes/crucial-x9/ideias/econo-market/scripts/patch-watermelondb-android.mjs))**:
   - Roda automaticamente após qualquer `npm install` (tanto localmente quanto nos workers do EAS Build).
   - Substitui as 3 únicas verificações `if (BuildConfig.DEBUG)` em `WMDatabaseDriver.java` e `WMDatabaseBridge.java` por `if (false)`, eliminando completamente a dependência do símbolo `BuildConfig` na compilação Java sem modificar nenhum `build.gradle`.
2. **Expo Config Plugin ([`plugins/withWatermelonDBAndroidFix.js`](file:///Volumes/crucial-x9/ideias/econo-market/plugins/withWatermelonDBAndroidFix.js))**:
   - Registrado em [`app.json`](file:///Volumes/crucial-x9/ideias/econo-market/app.json).
   - Usa `withDangerousMod` na fase de `expo prebuild` no EAS Build para garantir que `WMDatabaseDriver.java` e `WMDatabaseBridge.java` estejam com o patch aplicado antes do Gradle iniciar.
3. **Teste Guardrail na Pipeline ([`tests/uiIntegrity.test.ts`](file:///Volumes/crucial-x9/ideias/econo-market/tests/uiIntegrity.test.ts))**:
   - Verifica em toda execução do `npm run verify` que o plugin está ativo no `app.json`, que não há `afterEvaluate` injetado e que o `WMDatabaseDriver.java` está devidamente corrigido.


