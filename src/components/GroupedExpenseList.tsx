import { Expense, dueDayLabels } from '@/types/finance';
import { ExpenseCard } from './ExpenseCard';
import { Calendar, Folder, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface GroupedExpenseListProps {
  title: string;
  dueDay: 15 | 20 | 30;
  expenses: Expense[];
  total: number;
  onToggleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (expense: Expense) => void;
  onMoveToDueDay?: (id: string, newDueDay: 15 | 20 | 30) => void;
  groupColors: Record<string, string>;
}

const DRAG_MIME = 'application/x-mbf-expense-id';

export function GroupedExpenseList({
  title,
  dueDay,
  expenses,
  total,
  onToggleStatus,
  onDelete,
  onEdit,
  onMoveToDueDay,
  groupColors,
}: GroupedExpenseListProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [isDropTarget, setIsDropTarget] = useState(false);
  
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  // -------- Drag & drop entre grupos de vencimento --------
  const handleDragOver = (e: React.DragEvent) => {
    if (!onMoveToDueDay) return;
    if (!e.dataTransfer.types.includes(DRAG_MIME)) return;
    e.preventDefault(); // permite drop
    e.dataTransfer.dropEffect = 'move';
    if (!isDropTarget) setIsDropTarget(true);
  };
  const handleDragLeave = () => setIsDropTarget(false);
  const handleDrop = (e: React.DragEvent) => {
    if (!onMoveToDueDay) return;
    e.preventDefault();
    setIsDropTarget(false);
    const id = e.dataTransfer.getData(DRAG_MIME);
    if (id) onMoveToDueDay(id, dueDay);
  };

  const renderDraggableCard = (expense: Expense, index: number) => (
    <div
      key={expense.id}
      draggable={!!onMoveToDueDay}
      onDragStart={(e) => {
        if (!onMoveToDueDay) return;
        e.dataTransfer.setData(DRAG_MIME, expense.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      style={{ animationDelay: `${index * 50}ms` }}
      className={cn(onMoveToDueDay && 'cursor-grab active:cursor-grabbing')}
      title={onMoveToDueDay ? 'Arraste para outro dia de vencimento' : undefined}
    >
      <ExpenseCard
        expense={expense}
        onToggleStatus={onToggleStatus}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    </div>
  );

  if (expenses.length === 0) {
    // Se estiver vazio mas o handler existe, ainda vira zona de drop
    if (onMoveToDueDay) {
      return (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground transition-colors',
            isDropTarget ? 'border-primary bg-primary/10 text-primary' : 'border-muted-foreground/20',
          )}
        >
          {dueDayLabels[dueDay]} — arraste uma despesa aqui pra mover
        </div>
      );
    }
    return null;
  }

  // Agrupar despesas por groupName
  const groupedExpenses = expenses.reduce((acc, expense) => {
    const groupKey = expense.groupName || '_sem_grupo';
    if (!acc[groupKey]) {
      acc[groupKey] = [];
    }
    acc[groupKey].push(expense);
    return acc;
  }, {} as Record<string, Expense[]>);

  // Ordenar grupos: grupos nomeados primeiro (alfabeticamente), depois "sem grupo"
  const sortedGroupKeys = Object.keys(groupedExpenses).sort((a, b) => {
    if (a === '_sem_grupo') return 1;
    if (b === '_sem_grupo') return -1;
    return a.localeCompare(b);
  });

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(groupKey)) {
        newSet.delete(groupKey);
      } else {
        newSet.add(groupKey);
      }
      return newSet;
    });
  };

  const getGroupTotal = (groupExpenses: Expense[]) => {
    return groupExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  };

  const getGroupPaidTotal = (groupExpenses: Expense[]) => {
    return groupExpenses.filter(e => e.status === 'pago').reduce((sum, exp) => sum + exp.amount, 0);
  };

  return (
    <div
      className={cn(
        'space-y-4 animate-fade-in rounded-xl transition-colors',
        isDropTarget && 'ring-2 ring-primary bg-primary/5 p-2 -m-2',
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Calendar className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">{dueDayLabels[dueDay]}</h2>
            <p className="text-sm text-muted-foreground">
              {expenses.length} {expenses.length === 1 ? 'despesa' : 'despesas'}
              {Object.keys(groupedExpenses).length > 1 && 
                ` • ${Object.keys(groupedExpenses).filter(k => k !== '_sem_grupo').length} grupos`
              }
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">{formatCurrency(total)}</p>
          <p className="text-sm text-muted-foreground">Vence dia {dueDay}</p>
        </div>
      </div>

      <div className="space-y-4">
        {sortedGroupKeys.map((groupKey) => {
          const groupExpenses = groupedExpenses[groupKey];
          const isCollapsed = collapsedGroups.has(groupKey);
          const groupTotal = getGroupTotal(groupExpenses);
          const groupPaid = getGroupPaidTotal(groupExpenses);
          const isFullyPaid = groupPaid === groupTotal;
          const hasGroup = groupKey !== '_sem_grupo';
          const groupColor = groupColors[groupKey] ?? '#3b82f6';

          if (!hasGroup) {
            // Renderizar despesas sem grupo diretamente
            return (
              <div key={groupKey} className="space-y-3">
                {groupExpenses.map((expense, index) => renderDraggableCard(expense, index))}
              </div>
            );
          }

          // Renderizar grupo com header colapsável
          return (
            <div 
              key={groupKey} 
              className={cn(
                "rounded-xl border-2 overflow-hidden transition-all",
                isFullyPaid ? "bg-success/5" : "bg-primary/5"
              )}
              style={{ borderColor: groupColor }}
            >
              <Button
                variant="ghost"
                className="w-full flex items-center justify-between p-4 h-auto hover:bg-transparent"
                onClick={() => toggleGroup(groupKey)}
              >
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg",
                    isFullyPaid ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
                  )} style={{ color: groupColor }}>
                    <Folder className="h-4 w-4" />
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{groupKey}</span>
                      <Badge variant="secondary" className="text-xs">
                        {groupExpenses.length} {groupExpenses.length === 1 ? 'item' : 'itens'}
                      </Badge>
                      {isFullyPaid && (
                        <Badge className="bg-success/10 text-success text-xs">
                          Pago
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(groupPaid)} de {formatCurrency(groupTotal)} pago
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "text-lg font-bold",
                    isFullyPaid ? "text-success" : "text-primary"
                  )}>
                    {formatCurrency(groupTotal)}
                  </span>
                  {isCollapsed ? (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
              </Button>
              
              {!isCollapsed && (
                <div className="px-4 pb-4 space-y-3">
                  {groupExpenses.map((expense, index) => renderDraggableCard(expense, index))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}