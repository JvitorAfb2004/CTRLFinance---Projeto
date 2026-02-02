# CTRL Finance

Aplicação de controle financeiro com múltiplas carteiras (contas de gestão), contas financeiras, entradas/saídas fixas e cartões. UI minimalista, foco em fluxo rápido e dados claros para uso pessoal ou empresarial.

## Stack
- Next.js (Pages Router) + React 18
- HeroUI + Tailwind CSS
- Firebase Auth + Firestore
- Firebase Admin SDK (verificação de senha de carteira)
- iconsax-react, framer-motion

## Funcionalidades principais
- Carteiras (contas de gestão) com senha numérica opcional e sessão temporária
- Contas financeiras com saldo inicial e saldo atual calculado
- Entradas e saídas (com opção de transações fixas mensais)
- Cartões e compras parceladas (fatura por mês)
- Relatórios por mês ou por período
- Tema claro/escuro
- Tutorial inicial em modal (com “não mostrar novamente”)

## Demo
Teste online: `https://ctrl.joaovitorafb.site/`

## Funcionalidades (visão do usuário)
- Criar múltiplas carteiras para separar finanças (pessoal, empresa, etc.)
- Proteger carteiras com senha numérica
- Trocar de carteira rapidamente no menu
- Cadastrar contas financeiras e acompanhar saldo atual
- Registrar entradas/saídas avulsas ou fixas (repetem mensalmente)
- Controlar cartão: compras e parcelas por mês
- Gerar relatórios por mês ou por intervalo

## Páginas e o que dá para fazer
### `/dashboard`
- Visão geral do mês: entradas, saídas e cartão
- Gráficos de distribuição
- Tutorial inicial (modal)

### `/contas`
- Criar/editar/excluir carteiras (contas de gestão)
- Definir/remover senha da carteira
- Criar/editar/excluir contas financeiras
- Visualizar saldo inicial e saldo atual por conta

### `/entradas`
- Criar/editar/excluir entradas
- Marcar como fixa (repete mensalmente)
- Definir status (pendente/parcial/recebido)
- Vincular a uma conta financeira

### `/saidas`
- Criar/editar/excluir saídas
- Marcar como fixa (repete mensalmente)
- Definir status (pendente/parcial/pago)
- Vincular a uma conta financeira

### `/cartoes`
- Criar/editar/excluir cartões (modal)
- Registrar compras (parceladas ou não)
- Visualizar parcelas do mês e marcar como paga/pendente

### `/relatorio`
- Gerar relatório por mês ou por período
- Consolidado de entradas, saídas e cartão

## Regras de negócio (resumo)
- Tudo é vinculado à carteira ativa.
- Carteira protegida exige senha numérica para desbloquear (sessão expira em ~10 min).
- Saldo atual = saldo inicial + entradas recebidas - saídas pagas.
- Compras de cartão geram parcelas por mês de referência.
- Transações fixas aparecem todos os meses a partir do mês configurado.

## Modelo de dados (resumo)
```
User (Firebase Auth)
  └─ managementAccounts (carteiras)
      ├─ financialAccounts (contas)
      ├─ incomes (entradas)
      ├─ expenses (saídas)
      ├─ creditCards (cartões)
      ├─ cardPurchases (compras)
      └─ cardInstallments (parcelas)
```

## Segurança
- Regras do Firestore validam ownership via `userId`.
- Senha da carteira é criptografada no servidor (Firebase Admin) e fica em
  `managementAccountSecrets` (bloqueado para leitura/gravação do client).
- Sessão de desbloqueio por carteira com expiração (10 min).

## Rotas internas de API
Usadas apenas para senha da carteira (server-side):
- `POST /api/management-accounts/set-password`
- `POST /api/management-accounts/verify`
- `POST /api/management-accounts/remove-password`
- `POST /api/management-accounts/delete`

## Variáveis de ambiente
Client (Next.js):
```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Server (Admin SDK):
```
FIREBASE_ADMIN_PROJECT_ID=
FIREBASE_ADMIN_CLIENT_EMAIL=
FIREBASE_ADMIN_PRIVATE_KEY=  # com \\n
```

## Scripts
- `npm run dev` – desenvolvimento
- `npm run build` – build
- `npm run start` – produção
- `npm run lint` – lint (fix)

## Setup local (resumo)
1. Crie um projeto no Firebase (Auth + Firestore).
2. Preencha as variáveis de ambiente (client e admin).
3. (Opcional) Publique regras do Firestore:
   ```
   firebase deploy --only firestore:rules
   ```
4. Rode `npm install` e `npm run dev`.

## Estrutura de pastas
- `pages/` – páginas e rotas API
- `components/` – componentes de UI
- `contexts/` – estado global (auth/management)
- `lib/` – utilitários (Firebase, formatação, etc.)
- `firestore.rules` – regras do Firestore
- `styles/` – estilos globais

## Observações
- Relatório por período faz filtro em memória para evitar índices compostos; se o volume crescer,
  considere criar índices no Firestore e mover o filtro para o banco.
- Arquivo `.env` não está versionado (por segurança).
