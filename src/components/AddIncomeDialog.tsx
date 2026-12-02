import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Plus } from 'lucide-react';
import { Income, IncomeType, FamilyProfile, incomeTypeLabels, dueDayOrder, dueDayLabels } from '@/types/finance';

interface AddIncomeDialogProps {
  profiles: FamilyProfile[];
  selectedMonth: number;
  selectedYear: number;
  onAdd: (income: Omit<Income, 'id' | 'createdAt'>) => void;
}

export function AddIncomeDialog({ 
  profiles, 
  selectedMonth, 
  selectedYear, 
  onAdd 
}: AddIncomeDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<IncomeType>('salario');
  const [amount, setAmount] = useState('');
  const [paymentDay, setPaymentDay] = useState<'15' | '20' | '30'>('30');
  const [isRecurrent, setIsRecurrent] = useState(true);
  const [profileId, setProfileId] = useState(profiles[0]?.id || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (!name || isNaN(parsedAmount) || !profileId) return;

    onAdd({
      name,
      type,
      amount: parsedAmount,
      paymentDay: Number(paymentDay) as 15 | 20 | 30,
      isRecurrent,
      profileId,
      month: selectedMonth,
      year: selectedYear,
    });

    setOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setType('salario');
    setAmount('');
    setPaymentDay('30');
    setIsRecurrent(true);
    setProfileId(profiles[0]?.id || '');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-1.5 sm:gap-2 h-8 sm:h-9 px-2.5 sm:px-4 text-xs sm:text-sm">
          <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span className="hidden xs:inline">Nova </span>Receita
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adicionar Nova Receita</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="income-name">Nome</Label>
            <Input
              id="income-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Salário, Freelance..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={type} onValueChange={(v) => setType(v as IncomeType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(incomeTypeLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="income-amount">Valor (R$)</Label>
              <Input
                id="income-amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Perfil</Label>
            <Select value={profileId || undefined} onValueChange={setProfileId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um perfil" />
              </SelectTrigger>
              <SelectContent>
                {profiles.filter(p => p.id).map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Pagamento</Label>
            <Select value={paymentDay} onValueChange={(value) => setPaymentDay(value as '15' | '20' | '30')}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {dueDayOrder.map((day) => <SelectItem key={day} value={String(day)}>{dueDayLabels[day]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="recurrent">Receita recorrente</Label>
            <Switch
              id="recurrent"
              checked={isRecurrent}
              onCheckedChange={setIsRecurrent}
            />
          </div>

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
