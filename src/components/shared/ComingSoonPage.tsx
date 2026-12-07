import { Link } from 'react-router-dom'
import { CalendarClock, Lock, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const iconBg: Record<string, string> = {
  violet: 'bg-violet-100 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
  cyan: 'bg-cyan-100 text-cyan-600',
  blue: 'bg-[#024756]/10 text-[#024756]',
}

type ComingSoonPageProps = {
  title: string
  description: string
  icon: LucideIcon
  iconColor?: keyof typeof iconBg
  externalNotice?: string
}

export function ComingSoonPage({
  title,
  description,
  icon: Icon,
  iconColor = 'violet',
  externalNotice,
}: ComingSoonPageProps) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex max-w-md flex-col items-center gap-5">
        <div
          className={`flex size-16 items-center justify-center rounded-2xl ${iconBg[iconColor] ?? iconBg.violet}`}
        >
          <Icon className="size-8" />
        </div>

        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <Badge variant="secondary" className="font-medium">
          Em breve
        </Badge>

        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>

        {externalNotice && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {externalNotice}
          </div>
        )}

        <Button asChild variant="outline" className="mt-2">
          <Link to="/">
            <CalendarClock className="mr-2 size-4" />
            Voltar ao Dashboard
          </Link>
        </Button>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground/70">
          <Lock className="size-3" />
          Nenhum dado foi criado ou alterado por esta página
        </p>
      </div>
    </div>
  )
}
