import { Loader2 } from 'lucide-react'

/**
 * MODO MEI — banner do trial de 30 dias no topo do dashboard.
 *
 * Mostrado SOMENTE para empresas com profile='mei'. Cores da paleta do
 * projeto (#C4510A). A cobrança pós-trial (R$ 49,70/mês) é MANUAL — sem
 * gateway, sem botão de pagamento aqui.
 */
export default function MeiTrialBanner({
  daysLeft,
  totalDays,
  expired,
}: {
  daysLeft: number
  totalDays: number
  expired: boolean
  /** Indica que o perfil/trial ainda está carregando — mostra um esqueleto. */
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
