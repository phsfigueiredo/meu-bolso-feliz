import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { WishlistPurchase } from '@/types/finance';

interface Props {
  purchases: WishlistPurchase[];
  month: number;
  year: number;
  onAdd: (purchase: Omit<WishlistPurchase, 'id' | 'createdAt'>) => void;
  onUpdate: (purchase: WishlistPurchase) => void;
  onDelete: (id: string) => void;
}

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function WishlistPurchasesCard({ purchases = [], month, year, onAdd, onUpdate, onDelete }: Props) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [editing, setEditing] = useState<WishlistPurchase | null>(null);
  const pending = purchases.filter((purchase) => !purchase.isPurchased);
  const bought = purchases.filter((purchase) => purchase.isPurchased);
  const pendingTotal = pending.reduce((sum, purchase) => sum + purchase.amount, 0);
  const boughtTotal = bought.reduce((sum, purchase) => sum + purchase.amount, 0);

  const reset = () => {
    setName('');
    setAmount('');
    setEditing(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedAmount = Number(amount.replace(',', '.'));
    if (!name.trim() || !Number.isFinite(parsedAmount) || parsedAmount < 0) return;

    if (editing) {
      onUpdate({ ...editing, name: name.trim(), amount: parsedAmount });
    } else {
      onAdd({ name: name.trim(), amount: parsedAmount, month, year, isPurchased: false });
    }
    reset();
  };

  const startEdit = (purchase: WishlistPurchase) => {
    setEditing(purchase);
    setName(purchase.name);
    setAmount(String(purchase.amount));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-lg">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Quero comprar este mês
          </span>
          <Badge variant="secondary">{formatCurrency(pendingTotal)} pendente</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-sm">
          <div>
            <p className="text-muted-foreground">Seus desejos pendentes</p>
            <p className="font-semibold">{formatCurrency(pendingTotal)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Já comprados</p>
            <p className="font-semibold text-success">{formatCurrency(boughtTotal)}</p>
          </div>
        </div>

        <form onSubmit={submit} className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
          <div className="space-y-1">
            <Label htmlFor="wishlist-purchase-name">O que gostaria de comprar?</Label>
            <Input
              id="wishlist-purchase-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex.: máquina de lavar"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="wishlist-purchase-amount">Preço (R$)</Label>
            <Input
              id="wishlist-purchase-amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0,00"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button type="submit" className="gap-1.5">
              {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {editing ? 'Salvar' : 'Adicionar'}
            </Button>
            {editing && <Button type="button" variant="ghost" onClick={reset}>Cancelar</Button>}
          </div>
        </form>

        {purchases.length === 0 ? (
          <p className="py-3 text-center text-sm text-muted-foreground">
            Adicione algo que gostaria de comprar se sobrar dinheiro.
          </p>
        ) : (
          <div className="space-y-2">
            {purchases.map((purchase) => (
              <div key={purchase.id} className="flex items-center gap-2 rounded-lg border p-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  aria-label={purchase.isPurchased ? 'Marcar como não comprado' : 'Marcar como comprado'}
                  onClick={() => onUpdate({ ...purchase, isPurchased: !purchase.isPurchased })}
                >
                  {purchase.isPurchased
                    ? <CheckCircle2 className="h-5 w-5 text-success" />
                    : <Circle className="h-5 w-5 text-muted-foreground" />}
                </Button>
                <div className="min-w-0 flex-1">
                  <p className={purchase.isPurchased ? 'truncate line-through text-muted-foreground' : 'truncate font-medium'}>
                    {purchase.name}
                  </p>
                  <p className="text-sm text-muted-foreground">{formatCurrency(purchase.amount)}</p>
                </div>
                <Badge variant={purchase.isPurchased ? 'default' : 'outline'}>
                  {purchase.isPurchased ? 'Comprado' : 'Quero comprar'}
                </Badge>
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => startEdit(purchase)} aria-label="Editar item">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-destructive" onClick={() => onDelete(purchase.id)} aria-label="Excluir item">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
