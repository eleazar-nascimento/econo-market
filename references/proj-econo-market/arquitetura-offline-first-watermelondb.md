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

