import { StatCard } from './StatCard';
import { ExpensesByTypeChart } from './charts/ExpensesByTypeChart';
import { ExpensesByDueDayChart } from './charts/ExpensesByDueDayChart';
import { ExpenseType, WishlistDebt } from '@/types/finance';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  PiggyBank,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardProps {
  totalIncome: number;
  totalExpenses: number;
  totalPaid: number;
  totalPending: number;
  salaryCommitment: number;
  balance: number;
  expensesByType: Record<ExpenseType, number>;
  totalByDueDay: Record<15 | 20 | 30, number>;
  wishlistDebts?: WishlistDebt[];
}

export function Dashboard({
  totalIncome,
  totalExpenses,
  totalPaid,
  totalPending,
  salaryCommitment,
  balance,
  expensesByType,
  totalByDueDay,
  wishlistDebts = [],
}: DashboardProps) {
  const openWishlist = wishlistDebts.filter((d) => !d.isPaid);
  const wishlistOpenTotal = openWishlist.reduce((s, d) => s + d.amount, 0);
  const wishlistPaidTotal = wishlistDebts.filter((d) => d.isPaid).reduce((s, d) => s + d.amount, 0);
  const wishlistTotal = wishlistOpenTotal + wishlistPaidTotal;
  const wishlistProgress = wishlistTotal > 0 ? (wishlistPaidTotal / wishlistTotal) * 100 : 0;
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Main Stats */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
        <StatCard
          title="Renda Total"
          value={formatCurrency(totalIncome)}
          subtitle="Salário + Benefícios"
          icon={Wallet}
          variant="primary"
        />
        <StatCard
          title="Total de Gastos"
          value={formatCurrency(totalExpenses)}
          subtitle={`${formatPercent(salaryCommitment)} da renda`}
          icon={TrendingDown}
          variant={salaryCommitment > 80 ? 'destructive' : 'default'}
        />
        <StatCard
          title="Pago no Mês"
          value={formatCurrency(totalPaid)}
          icon={CheckCircle}
          variant="success"
        />
        <StatCard
          title="Saldo Disponível"
          value={formatCurrency(balance)}
          subtitle={balance < 0 ? 'Déficit' : 'Sobra'}
          icon={balance < 0 ? AlertCircle : PiggyBank}
          variant={balance < 0 ? 'destructive' : 'success'}
        />
      </div>

      {/* Secondary Stats - Ordem: 30, 15, 20 */}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 sm:grid-cols-4">
        <StatCard
          title="Pendente"
          value={formatCurrency(totalPending)}
          subtitle="A pagar este mês"
          icon={AlertCircle}
          variant={totalPending > totalIncome * 0.5 ? 'warning' : 'default'}
        />
        <StatCard
          title="1º Pag. (Dia 30)"
          value={formatCurrency(totalByDueDay[30])}
          subtitle="Total de gastos"
          icon={TrendingUp}
        />
        <StatCard
          title="2º Pag. (Dia 15)"
          value={formatCurrency(totalByDueDay[15])}
          subtitle="Total de gastos"
          icon={TrendingUp}
        />
        <StatCard
          title="3º Pag. (Dia 20)"
          value={formatCurrency(totalByDueDay[20])}
          subtitle="Total de gastos"
          icon={TrendingUp}
        />
      </div>

      {/* Wishlist debts summary */}
      {wishlistDebts.length > 0 && (
        <div className="rounded-xl border bg-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm sm:text-base">Sonhos de quitação</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              {openWishlist.length} pendente{openWishlist.length !== 1 ? 's' : ''}
              {wishlistDebts.length - openWishlist.length > 0 &&
                ` • ${wishlistDebts.length - openWishlist.length} quitada${wishlistDebts.length - openWishlist.length !== 1 ? 's' : ''}`}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 text-xs sm:text-sm">
            <div>
              <p className="text-muted-foreground">A quitar</p>
              <p className="font-bold text-base sm:text-lg">{formatCurrency(wishlistOpenTotal)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Já quitado</p>
              <p className={cn('font-bold text-base sm:text-lg', wishlistPaidTotal > 0 && 'text-success')}>
                {formatCurrency(wishlistPaidTotal)}
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="text-muted-foreground">Progresso</p>
              <p className="font-bold text-base sm:text-lg">{wishlistProgress.toFixed(0)}%</p>
            </div>
          </div>
          {wishlistTotal > 0 && (
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(wishlistProgress, 100)}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="stat-card">
          <h3 className="mb-3 sm:mb-4 text-base sm:text-lg font-semibold">Gastos por Categoria</h3>
          <ExpensesByTypeChart data={expensesByType} />
        </div>
        <div className="stat-card">
          <h3 className="mb-3 sm:mb-4 text-base sm:text-lg font-semibold">Gastos por Dia de Vencimento</h3>
          <ExpensesByDueDayChart data={totalByDueDay} />
        </div>
      </div>
    </div>
  );
}
