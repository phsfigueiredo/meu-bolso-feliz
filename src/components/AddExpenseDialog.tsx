import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Folder } from 'lucide-react';
import { Expense, PaymentType, PaymentMethod, FamilyProfile, ExpenseCategory, paymentMethodLabels, dueDayOrder, dueDayLabels } from '@/types/finance';

interface AddExpenseDialogProps {
  profiles: FamilyProfile[];
  selectedMonth: number;
  selectedYear: number;
  debtGroups?: string[];
  categories?: ExpenseCategory[];
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

export function AddExpenseDialog({ profiles, selectedMonth, selectedYear, debtGroups = [], categories = [], onAdd }: AddExpenseDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState<'15' | '20' | '30'>('30');
  const [paymentType, setPaymentType] = useState<PaymentType>('recorrente');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [currentInstallment, setCurrentInstallment] = useState('');
  const [profileId, setProfileId] = useState(profiles[0]?.id || '');
  const [endDate, setEndDate] = useState('');
  const [groupName, setGroupName] = useState('');
  const [category, setCategory] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount.replace(',', '.'));

    if (!name || isNaN(parsedAmount) || !profileId) return;

    const currentInstallmentValue = paymentType === 'parcelado' ? (parseInt(currentInstallment) || 1) : undefined;
    const totalInstallmentsValue = paymentType === 'parcelado' ? (parseInt(totalInstallments) || 12) : undefined;
    const expense: Omit<Expense, 'id' | 'createdAt'> = {
      name,
      type: 'outros',
      amount: parsedAmount,
      dueDay: parseInt(dueDay) as 15 | 20 | 30,
      paymentType,
      paymentMethod,
      status: 'nao_pago',
      totalPaid: 0,
      totalRemaining: parsedAmount,
      profileId,
      month: selectedMonth,
      year: selectedYear,
      groupName: groupName || undefined,
      category: category || undefined,
      ...(paymentType === 'parcelado' && {
        currentInstallment: currentInstallmentValue,
        totalInstallments: totalInstallmentsValue,
        endDate: endDate || undefined,
      }),
    };
    onAdd(expense);

    setOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setAmount('');
    setDueDay('30');
    setPaymentType('recorrente');
    setPaymentMethod('pix');
    setTotalInstallments('');
    setCurrentInstallment('');
    setProfileId(profiles[0]?.id || '');
    setEndDate('');
    setGroupName('');
    setCategory('');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2.5 sm:px-4 text-xs sm:text-sm">
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden xs:inline">Nova </span>Despesa
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar Nova Despesa</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da Despesa</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Nubank, Aluguel..."
            />
          </div>

          <div className="space-y-2">
            <Label>Perfil</Label>
            <Select value={profileId} onValueChange={setProfileId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um perfil" />
              </SelectTrigger>
              <SelectContent>
                {profiles.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Dia de Vencimento</Label>
              <Select value={dueDay} onValueChange={(v) => setDueDay(v as '15' | '20' | '30')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {dueDayOrder.map((day) => (
                    <SelectItem key={day} value={day.toString()}>
                      {dueDayLabels[day]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Forma de Pagamento</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(paymentMethodLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Folder className="h-4 w-4" />
                Grupo (opcional)
              </Label>
              <Select value={groupName || "__none__"} onValueChange={(v) => setGroupName(v === "__none__" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Sem grupo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Sem grupo</SelectItem>
                  {debtGroups.map((group) => (
                    <SelectItem key={group} value={group}>
                      {group}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Categoria (opcional)</Label>
              <Select value={category || "__none__"} onValueChange={(v) => setCategory(v === "__none__" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Sem categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Sem categoria</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.name} value={c.name}>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full inline-block"
                          style={{ backgroundColor: c.color }}
                        />
                        {c.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tipo de Pagamento</Label>
            <Select value={paymentType} onValueChange={(v) => setPaymentType(v as PaymentType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recorrente">Recorrente</SelectItem>
                <SelectItem value="parcelado">Parcelado</SelectItem>
                <SelectItem value="unico">Pagamento único</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {paymentType === 'parcelado' && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currentInstallment">Parcela Atual</Label>
                  <Input
                    id="currentInstallment"
                    type="number"
                    value={currentInstallment}
                    onChange={(e) => setCurrentInstallment(e.target.value)}
                    placeholder="Ex: 22"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="installments">Total de Parcelas</Label>
                  <Input
                    id="installments"
                    type="number"
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(e.target.value)}
                    placeholder="Ex: 24"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Data Final (opcional)</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Adicionar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
