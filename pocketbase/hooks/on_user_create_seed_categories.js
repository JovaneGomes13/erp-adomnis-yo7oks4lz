// Hook legado (Fase 0) — desativado em 0.0.143, quando o onboarding /onboarding
// (onboarding_seed_categories.pb.js) passou a ser o ÚNICO caminho de seed do
// plano de contas, sempre com `company` setada.
//
// Motivo da retirada: este hook criava categorias com user_id mas SEM
// `company`. Como as regras de API de financial_categories aceitam
// `(company = @request.auth.company || company = '')`, essas raízes órfãs
// ("1. Receitas" / "2. Despesas" sem empresa) eram visíveis para TODAS as
// empresas, multiplicando os grupos raiz na árvore de /financeiro/categorias
// e nas telas que consomem categorias (DRE, Contas a Pagar/Receber).
//
// Mantido como no-op para preservar o histórico de versões do backend.

export {}
