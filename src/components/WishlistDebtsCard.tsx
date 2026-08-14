import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Target, Plus, Pencil, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WishlistDebt } from '@/types/finance';

interface Props {
  debts: WishlistDebt[];
  onAdd: (d: Omit<WishlistDebt, 'id' | 'createdAt'>) => void;
  onUpdate: (d: WishlistDebt) => void;
  onDelete: (id: string) => void;
}

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const PRIORITY_LABEL: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Alta',
  2: 'Média-alta',
  3: 'Média',
  4: 'Média-baixa',
  5: 'Baixa',
};

const PRIORITY_COLOR: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'bg-red-500/15 text-red-600 dark:text-red-400',
  2: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  3: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400',
  4: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  5: 'bg-muted text-muted-foreground',
};

interface FormState {
  name: string;
  amount: string;
  notes: string;
  priority: 1 | 2 | 3 | 4 | 5;
  targetDate: string;
}

const EMPTY_FORM: FormState = { name: '', amount: '', notes: '', priority: 3, targetDate: '' };

export function WishlistDebtsCard({ debts, onAdd, onUpdate, onDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const openForCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openForEdit = (d: WishlistDebt) => {
    setEditing(d.id);
    setForm({
      name: d.name,
      amount: d.amount.toString(),
      notes: d.notes ?? '',
      priority: d.priority,
      targetDate: d.targetDate ?? '',
    });
    setOpen(true);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(form.amount.replace(',', '.'));
    if (!form.name.trim() || isNaN(parsedAmount)) return;
    if (editing) {
      const original = debts.find((d) => d.id === editing);
      if (!original) return;
      onUpdate({
        ...original,
        name: form.name.trim(),
        amount: parsedAmount,
        notes: form.notes.trim() || undefined,
        priority: form.priority,
        targetDate: form.targetDate || undefined,
      });
    } else {
      onAdd({
        name: form.name.trim(),
        amount: parsedAmount,
        notes: form.notes.trim() || undefined,
        priority: form.priority,
        isPaid: false,
        targetDate: form.targetDate || undefined,
      });
    }
    setOpen(false);
    setForm(EMPTY_FORM);
    setEditing(null);
  };

  const togglePaid = (d: WishlistDebt) =>
    onUpdate({ ...d, isPaid: !d.isPaid });

  const totalOpen = debts.filter((d) => !d.isPaid).reduce((s, d) => s + d.amount, 0);
  const totalPaid = debts.filter((d) => d.isPaid).reduce((s, d) => s + d.amount, 0);
  const openCount = debts.filter((d) => !d.isPaid).length;
  const paidCount = debts.filter((d) => d.isPaid).length;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-lg">
            <Target className="h-5 w-5 text-primary" />
            Dívidas Antigas a Quitar
          </span>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" onClick={openForCreate} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Adicionar</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editing ? 'Editar dívida' : 'Nova dívida a quitar'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="w-name">Nome</Label>
                  <Input
                    id="w-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ex: Financiamento antigo, cartão fechado..."
                    autoFocus
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="w-amount">Valor total</Label>
                    <Input
                      id="w-amount"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      placeholder="0,00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Prioridade</Label>
                    <Select
                      value={String(form.priority)}
                      onValueChange={(v) => setForm({ ...form, priority: Number(v) as 1 | 2 | 3 | 4 | 5 })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5].map((p) => (
                          <SelectItem key={p} value={String(p)}>
                            {PRIORITY_LABEL[p as 1 | 2 | 3 | 4 | 5]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="w-target">Meta de quitação (opcional)</Label>
                  <Input
                    id="w-target"
                    type="month"
                    value={form.targetDate}
                    onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="w-notes">Notas (opcional)</Label>
                  <Input
                    id="w-notes"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Detalhes, credor, etc."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
                  <Button type="submit" disabled={!form.name.trim() || !form.amount}>
                    {editing ? 'Salvar' : 'Adicionar'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {debts.length === 0 ? (
          <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
            Nenhuma dívida antiga cadastrada. Adicione as que você quer <br className="hidden sm:inline" />
            quitar um dia pra acompanhar o progresso.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <div className="rounded-md bg-background/50 p-3">
                <p className="text-xs text-muted-foreground">A quitar</p>
                <p className="text-base sm:text-lg font-bold">{brl(totalOpen)}</p>
                <p className="text-[10px] text-muted-foreground">
                  {openCount} {openCount === 1 ? 'dívida' : 'dívidas'}
                </p>
              </div>
              <div className="rounded-md bg-success/10 p-3">
                <p className="text-xs text-muted-foreground">Já quitado</p>
                <p className="text-base sm:text-lg font-bold text-success">{brl(totalPaid)}</p>
                <p className="text-[10px] text-muted-foreground">
                  {paidCount} {paidCount === 1 ? 'dívida' : 'dívidas'}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              {debts.map((d) => (
                <div
                  key={d.id}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border p-2.5 transition-opacity',
                    d.isPaid && 'opacity-60',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => togglePaid(d)}
                    className={cn('shrink-0 transition-colors', d.isPaid ? 'text-success' : 'text-muted-foreground hover:text-foreground')}
                    title={d.isPaid ? 'Marcar como não quitada' : 'Marcar como quitada'}
                  >
                    {d.isPaid ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn('font-medium truncate', d.isPaid && 'line-through')}>
                        {d.name}
                      </span>
                      <Badge className={cn('text-[10px]', PRIORITY_COLOR[d.priority])}>
                        {PRIORITY_LABEL[d.priority]}
                      </Badge>
                    </div>
                    {(d.notes || d.targetDate) && (
                      <p className="text-xs text-muted-foreground truncate">
                        {d.notes}
                        {d.notes && d.targetDate ? ' • ' : ''}
                        {d.targetDate ? `Meta: ${d.targetDate}` : ''}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-sm">{brl(d.amount)}</p>
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openForEdit(d)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => {
                        if (confirm(`Excluir "${d.name}" da lista?`)) onDelete(d.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
