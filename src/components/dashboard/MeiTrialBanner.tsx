import { Loader2 } from 'lucide-react'
import type { TrialStatus } from '@/services/mei'

/**
 * MODO MEI — banner do trial de 30 dias no topo do dashboard.
 *
 * Recebe o status pronto (services/mei.ts getTrialStatus(company)) e
 * renderiza null para empresa 'completa' (inclui legado/perfil vazio) —
 * nunca quebra o dashboard. Cores da paleta do projeto (#C4510A).
 * A cobrança pós-trial (R$ 49,70/mês) é MANUAL — sem gateway, sem botão
 * de pagamento aqui.
 */
export default function MeiTrialBanner({
  status,
  loading = false,
}: {
  /** Estado do trial da empresa; null enquanto a empresa ainda não carregou. */
  status: TrialStatus | null
  /** True enquanto o auth context ainda resolve a empresa — mostra um esqueleto. */
  loading?: boolean
}) {
  if (loading) {
    return (
      <div
        className="flex items-center gap-3 rounded-xl border border-[#C4510A]/30 bg-[#C4510A]/5 p-4"
        aria-live="polite"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[#C4510A]" aria-hidden="true" />
        <span className="text-sm text-[#7A3A08]">Carregando situação da conta...</span>
      </div>
    )
  }

  // Empresa 'completa' (ou perfil vazio/legado) OU empresa Mei fora do trial:
  // nenhum banner — o dashboard segue normal, sem erro.
  if (!status || !status.inTrial) return null

  const { daysLeft, totalDays, expired } = status

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-[#C4510A]/40 bg-[#C4510A] p-4 text-white shadow-sm md:p-5"
    >
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold">
            {expired
              ? 'Seu período de teste grátis terminou'
              : daysLeft === 1
                ? 'Último dia do seu período de teste grátis!'
                : `Você tem ${daysLeft} dias grátis restantes`}
          </p>
          <p className="mt-1 text-sm text-white/90">
            {expired ? (
              <>
                Fale com quem te convidou para ativar o plano MEI de <strong>R$ 49,70/mês</strong> —
                a cobrança é combinada manualmente, sem pagamento pelo app.
              </>
            ) : (
              <>
                Após os {totalDays} dias grátis, o plano MEI custa <strong>R$ 49,70/mês</strong> — a
                cobrança é combinada manualmente, sem pagamento pelo app.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
