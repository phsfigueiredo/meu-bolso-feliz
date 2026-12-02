import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Expense, Income, FamilyProfile, ExpenseCategory, WishlistDebt, WishlistPurchase, FinancialHealth } from '@/types/finance';
import { storage as api } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export function useFinances() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [profiles, setProfiles] = useState<FamilyProfile[]>([]);
  const [debtGroups, setDebtGroups] = useState<string[]>([]);
  const [debtGroupColors, setDebtGroupColors] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [wishlistDebts, setWishlistDebts] = useState<WishlistDebt[]>([]);
  const [allWishlistPurchases, setAllWishlistPurchases] = useState<WishlistPurchase[]>([]);

  const [selectedProfileId, setSelectedProfileId] = useState<string | 'all'>('all');
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  // Padrão: mês/ano corrente (a UI arranca já no período atual)
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadedOnceRef = useRef(false);

  const reloadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const s = await api.getState();
      setProfiles(s.profiles);
      setIncomes(s.incomes);
      setExpenses(s.expenses);
      setDebtGroups(s.debtGroups);
      setDebtGroupColors(s.debtGroupColors ?? {});
      setCategories(s.categories ?? []);
      setWishlistDebts(s.wishlistDebts ?? []);
      setAllWishlistPurchases(s.wishlistPurchases ?? []);
      setLastSaved(s.lastSaved ? new Date(s.lastSaved) : null);
      setApiError(null);
      loadedOnceRef.current = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setApiError(msg);
      // Só faz toast se já tinha carregado antes — evita ruído na primeira
      // tentativa (que pode falhar por race com JWT ainda não propagado)
      if (loadedOnceRef.current) {
        toast.error('Falha ao carregar dados', { description: msg });
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Recarrega no mount E toda vez que a sessão Supabase muda (sign-in,
  // token refresh, sign-out → sign-in). Consertar o "tela em branco no
  // primeiro login" — antes o fetch podia acontecer antes do JWT estar
  // pronto e falhar silenciosamente.
  useEffect(() => {
    void reloadAll();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) return;
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') {
        void reloadAll();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [reloadAll]);

  const withErrorToast = useCallback(async <T,>(op: () => Promise<T>, label: string): Promise<T | null> => {
    try {
      return await op();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[${label}]`, err);
      toast.error(`Falha ao ${label}`, { description: msg });
      return null;
    }
  }, []);

  // Filters ---------------------------------------------------------------
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const matchMonth = exp.month === selectedMonth && exp.year === selectedYear;
      const matchProfile = selectedProfileId === 'all' || exp.profileId === selectedProfileId;
      return matchMonth && matchProfile;
    });
  }, [expenses, selectedMonth, selectedYear, selectedProfileId]);

  const filteredIncomes = useMemo(() => {
    return incomes.filter((inc) => {
      const matchMonth = inc.month === selectedMonth && inc.year === selectedYear;
      const matchProfile = selectedProfileId === 'all' || inc.profileId === selectedProfileId;
      return matchMonth && matchProfile;
    });
  }, [incomes, selectedMonth, selectedYear, selectedProfileId]);

  // Aggregates ------------------------------------------------------------
  const totalIncome = useMemo(
    () => filteredIncomes.reduce((sum, inc) => sum + inc.amount, 0),
    [filteredIncomes],
  );
  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0),
    [filteredExpenses],
  );
  const totalPaid = useMemo(
    () => filteredExpenses.filter((e) => e.status === 'pago').reduce((s, e) => s + e.amount, 0),
    [filteredExpenses],
  );
  const totalPending = useMemo(
    () => filteredExpenses.filter((e) => e.status === 'nao_pago').reduce((s, e) => s + e.amount, 0),
    [filteredExpenses],
  );
  const salaryCommitment = useMemo(
    () => (totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0),
    [totalExpenses, totalIncome],
  );
  const balance = useMemo(() => totalIncome - totalExpenses, [totalIncome, totalExpenses]);

  const expensesByDueDay = useMemo(() => ({
    15: filteredExpenses.filter((e) => e.dueDay === 15),
    20: filteredExpenses.filter((e) => e.dueDay === 20),
    30: filteredExpenses.filter((e) => e.dueDay === 30),
  }), [filteredExpenses]);

  const expensesByDueDateStatus = useMemo(() => {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    const isCurrentPeriod = selectedMonth === currentMonth && selectedYear === currentYear;
    const endOfWeekDay = currentDay + 7;

    const todayExpenses = filteredExpenses.filter((exp) => {
      if (!isCurrentPeriod) return false;
      return exp.dueDay === currentDay && exp.status === 'nao_pago';
    });
    const thisWeekExpenses = filteredExpenses.filter((exp) => {
      if (exp.status === 'pago') return false;
      if (!isCurrentPeriod) return false;
      return exp.dueDay >= currentDay && exp.dueDay <= endOfWeekDay;
    });
    const upcomingExpenses = filteredExpenses.filter((exp) => {
      if (exp.status === 'pago') return false;
      if (!isCurrentPeriod) {
        if (selectedYear > currentYear) return true;
        if (selectedYear === currentYear && selectedMonth > currentMonth) return true;
        return false;
      }
      return exp.dueDay > currentDay;
    });
    const overdueExpenses = filteredExpenses.filter((exp) => {
      if (exp.status === 'pago') return false;
      if (!isCurrentPeriod) {
        if (selectedYear < currentYear) return true;
        if (selectedYear === currentYear && selectedMonth < currentMonth) return true;
        return false;
      }
      return exp.dueDay < currentDay;
    });

    return {
      all: filteredExpenses,
      today: todayExpenses,
      thisWeek: thisWeekExpenses,
      upcoming: upcomingExpenses,
      overdue: overdueExpenses,
    };
  }, [filteredExpenses, selectedMonth, selectedYear]);

  const totalByDueDay = useMemo(() => ({
    15: expensesByDueDay[15].reduce((s, e) => s + e.amount, 0),
    20: expensesByDueDay[20].reduce((s, e) => s + e.amount, 0),
    30: expensesByDueDay[30].reduce((s, e) => s + e.amount, 0),
  }), [expensesByDueDay]);



  // Próximas dívidas a acabar: usa currentInstallment/totalInstallments como
  // fonte principal (o "2/3" que aparece na frente da conta). Deduplica por
  // nome pegando a ocorrência com a parcela mais avançada, ordena pelas que
  // faltam menos parcelas até quitar.
  const upcomingDebtEndings = useMemo(() => {
    const byName = new Map<string, typeof expenses[number]>();

    for (const e of expenses) {
      if (e.paymentType !== 'parcelado') continue;
      if (e.currentInstallment == null || e.totalInstallments == null) continue;
      if (e.currentInstallment >= e.totalInstallments) continue; // já quitada
      const existing = byName.get(e.name);
      if (!existing || (e.currentInstallment ?? 0) > (existing.currentInstallment ?? 0)) {
        byName.set(e.name, e);
      }
    }

    return Array.from(byName.values())
      .sort((a, b) => {
        const ra = (a.totalInstallments! - a.currentInstallment!);
        const rb = (b.totalInstallments! - b.currentInstallment!);
        return ra - rb; // menos parcelas restantes primeiro
      })
      .slice(0, 5);
  }, [expenses]);

  // Saúde financeira do MÊS SELECIONADO — cada mês tem seu próprio score,
  // sem janela nem média. Assim dá pra comparar mês a mês navegando no seletor.
  const financialHealth = useMemo((): FinancialHealth => {
    const effIncome = totalIncome;
    const effExpense = totalExpenses;
    const effBalance = balance;
    const currentPeriodKey = today.getFullYear() * 12 + today.getMonth();
    const selectedPeriodKey = selectedYear * 12 + selectedMonth - 1;
    const isFuturePeriod = selectedPeriodKey > currentPeriodKey;
    const isPastPeriod = selectedPeriodKey < currentPeriodKey;
    const currentDay = today.getDate();
    const daysInSelectedMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const effectiveDay = (day: number) => Math.min(day, daysInSelectedMonth);

    const incomeReceived = isFuturePeriod
      ? 0
      : isPastPeriod
        ? effIncome
        : incomes.filter((income) => effectiveDay(income.paymentDay ?? 30) <= currentDay).reduce((sum, income) => sum + income.amount, 0);
    const paidExpenses = isFuturePeriod
      ? 0
      : expenses.filter((expense) => expense.status === 'pago').reduce((sum, expense) => sum + expense.amount, 0);
    const overdueExpenses = isFuturePeriod
      ? 0
      : isPastPeriod
        ? totalPending
        : expenses.filter((expense) => expense.status === 'nao_pago' && effectiveDay(expense.dueDay) < currentDay).reduce((sum, expense) => sum + expense.amount, 0);
    const balanceAfterDue = incomeReceived - paidExpenses - overdueExpenses;

    const savingsRate = effIncome > 0 ? ((effIncome - effExpense) / effIncome) * 100 : 0;
    const debtToIncomeRatio = effIncome > 0 ? (effExpense / effIncome) * 100 : 0;
    const emergencyFundMonths = effExpense > 0 && effBalance > 0 ? effBalance / effExpense : 0;
    const emptyHealth: FinancialHealth = {
      score: 0,
      status: 'critico',
      savingsRate: 0,
      debtToIncomeRatio: 0,
      emergencyFundMonths: 0,
      incomeReceived,
      paidExpenses,
      overdueExpenses,
      balanceAfterDue,
    };

    if (effIncome === 0 && effExpense === 0) return emptyHealth;
    if (effIncome === 0 && effExpense > 0) return { ...emptyHealth, debtToIncomeRatio: 100 };

    let score = 50;
    if (savingsRate >= 20) score += 30;
    else if (savingsRate >= 10) score += 20;
    else if (savingsRate >= 5) score += 10;
    else if (savingsRate < 0) score -= 30;

    if (debtToIncomeRatio <= 30) score += 25;
    else if (debtToIncomeRatio <= 50) score += 15;
    else if (debtToIncomeRatio <= 70) score += 5;
    else if (debtToIncomeRatio <= 90) score -= 10;
    else if (debtToIncomeRatio <= 100) score -= 20;
    else score -= 35;

    if (emergencyFundMonths >= 3) score += 5;
    if (overdueExpenses > 0) {
      const overdueRate = effIncome > 0 ? overdueExpenses / effIncome : 1;
      score -= Math.min(30, 10 + Math.round(overdueRate * 20));
    }
    if (!isPastPeriod && !isFuturePeriod && balanceAfterDue < 0) score -= 10;

    score = Math.max(0, Math.min(100, Math.round(score)));

    let status: FinancialHealth['status'];
    if (score >= 80) status = 'excelente';
    else if (score >= 60) status = 'bom';
    else if (score >= 40) status = 'regular';
    else if (score >= 20) status = 'ruim';
    else status = 'critico';

    return { score, status, savingsRate, debtToIncomeRatio, emergencyFundMonths, incomeReceived, paidExpenses, overdueExpenses, balanceAfterDue };
  }, [totalIncome, totalExpenses, totalPending, balance, incomes, expenses, selectedMonth, selectedYear, today]);

  // Mutations -------------------------------------------------------------
  // Move uma despesa entre dias de vencimento (arrastando entre os grupos)
  const moveExpenseDueDay = useCallback(async (id: string, newDueDay: 15 | 20 | 30) => {
    const current = expenses.find((e) => e.id === id);
    if (!current || current.dueDay === newDueDay) return;

    // Otimista: atualiza local imediatamente pra feedback visual instantâneo
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, dueDay: newDueDay } : e)));
    setHasUnsavedChanges(true);

    const updated = await withErrorToast(
      () => api.updateExpense({ ...current, dueDay: newDueDay }),
      'mover despesa',
    );
    if (updated) {
      setExpenses((prev) => prev.map((e) => (e.id === id ? updated : e)));
    } else {
      // Rollback em caso de falha
      setExpenses((prev) => prev.map((e) => (e.id === id ? current : e)));
    }
  }, [expenses, withErrorToast]);

  const toggleExpenseStatus = useCallback(async (id: string) => {
    const updated = await withErrorToast(() => api.toggleExpense(id), 'alternar status');
    if (updated) {
      setExpenses((prev) => prev.map((e) => (e.id === id ? updated : e)));
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const addExpense = useCallback(async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    const created = await withErrorToast(() => api.createExpense(expense), 'criar despesa');
    if (created) {
      setExpenses((prev) => [...prev, created]);
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const deleteExpense = useCallback(async (id: string) => {
    const snapshot = expenses.find((e) => e.id === id);
    const ok = await withErrorToast(async () => { await api.deleteExpense(id); return true; }, 'remover despesa');
    if (ok) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      setHasUnsavedChanges(true);
      if (snapshot) {
        toast('Despesa removida', {
          description: snapshot.name,
          duration: 5000,
          action: {
            label: 'Desfazer',
            onClick: async () => {
              const restored = await withErrorToast(
                () => api.createExpense({ ...snapshot, id: undefined as unknown as string }),
                'restaurar despesa',
              );
              if (restored) setExpenses((prev) => [...prev, restored]);
            },
          },
        });
      }
    }
  }, [expenses, withErrorToast]);

  const updateExpense = useCallback(async (expense: Expense) => {
    const updated = await withErrorToast(() => api.updateExpense(expense), 'atualizar despesa');
    if (updated) {
      setExpenses((prev) => prev.map((e) => (e.id === expense.id ? updated : e)));
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const addIncome = useCallback(async (income: Omit<Income, 'id' | 'createdAt'>) => {
    const created = await withErrorToast(() => api.createIncome(income), 'criar renda');
    if (created) {
      setIncomes((prev) => [...prev, created]);
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const deleteIncome = useCallback(async (id: string) => {
    const snapshot = incomes.find((i) => i.id === id);
    const ok = await withErrorToast(async () => { await api.deleteIncome(id); return true; }, 'remover renda');
    if (ok) {
      setIncomes((prev) => prev.filter((i) => i.id !== id));
      setHasUnsavedChanges(true);
      if (snapshot) {
        toast('Renda removida', {
          description: snapshot.name,
          duration: 5000,
          action: {
            label: 'Desfazer',
            onClick: async () => {
              const restored = await withErrorToast(
                () => api.createIncome({ ...snapshot, id: undefined as unknown as string }),
                'restaurar renda',
              );
              if (restored) setIncomes((prev) => [...prev, restored]);
            },
          },
        });
      }
    }
  }, [incomes, withErrorToast]);

  const updateIncome = useCallback(async (income: Income) => {
    const updated = await withErrorToast(() => api.updateIncome(income), 'atualizar renda');
    if (updated) {
      setIncomes((prev) => prev.map((i) => (i.id === income.id ? updated : i)));
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const addProfile = useCallback(async (profile: Omit<FamilyProfile, 'id'>) => {
    const created = await withErrorToast(() => api.createProfile(profile), 'criar perfil');
    if (created) {
      setProfiles((prev) => [...prev, created]);
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const deleteProfile = useCallback(async (id: string) => {
    const ok = await withErrorToast(async () => { await api.deleteProfile(id); return true; }, 'remover perfil');
    if (ok) {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
      setExpenses((prev) => prev.filter((e) => e.profileId !== id));
      setIncomes((prev) => prev.filter((i) => i.profileId !== id));
      setHasUnsavedChanges(true);
    }
  }, [withErrorToast]);

  const getProfileById = useCallback(
    (id: string) => profiles.find((p) => p.id === id),
    [profiles],
  );

  const addDebtGroup = useCallback(async (name: string, color: string) => {
    if (debtGroups.includes(name)) return;
    const ok = await withErrorToast(async () => { await api.addDebtGroup(name, color); return true; }, 'criar grupo');
    if (ok) {
      setDebtGroups((prev) => (prev.includes(name) ? prev : [...prev, name]));
      setDebtGroupColors((prev) => ({ ...prev, [name]: color }));
    }
  }, [debtGroups, withErrorToast]);

  const editDebtGroup = useCallback(async (oldName: string, newName: string, color: string) => {
    const ok = await withErrorToast(async () => { await api.renameDebtGroup(oldName, newName, color); return true; }, 'atualizar grupo');
    if (ok) {
      setDebtGroups((prev) => prev.map((g) => (g === oldName ? newName : g)));
      setDebtGroupColors((prev) => { const next = { ...prev }; delete next[oldName]; next[newName] = color; return next; });
      if (oldName !== newName) setExpenses((prev) => prev.map((e) => (e.groupName === oldName ? { ...e, groupName: newName } : e)));
    }
  }, [withErrorToast]);

  const deleteDebtGroup = useCallback(async (name: string) => {
    const ok = await withErrorToast(async () => { await api.deleteDebtGroup(name); return true; }, 'remover grupo');
    if (ok) {
      setDebtGroups((prev) => prev.filter((g) => g !== name));
      setDebtGroupColors((prev) => { const next = { ...prev }; delete next[name]; return next; });
      setExpenses((prev) => prev.map((e) => (e.groupName === name ? { ...e, groupName: undefined } : e)));
    }
  }, [withErrorToast]);

  const wishlistPurchases = useMemo(
    () => allWishlistPurchases.filter((purchase) => purchase.month === selectedMonth && purchase.year === selectedYear),
    [allWishlistPurchases, selectedMonth, selectedYear],
  );

  const addWishlistPurchase = useCallback(async (purchase: Omit<WishlistPurchase, 'id' | 'createdAt'>) => {
    const created = await withErrorToast(() => api.addWishlistPurchase(purchase), 'adicionar item � lista de compras');
    if (created) setAllWishlistPurchases((prev) => [...prev, created]);
  }, [withErrorToast]);

  const updateWishlistPurchase = useCallback(async (purchase: WishlistPurchase) => {
    const updated = await withErrorToast(() => api.updateWishlistPurchase(purchase), 'atualizar item da lista');
    if (updated) setAllWishlistPurchases((prev) => prev.map((item) => item.id === purchase.id ? updated : item));
  }, [withErrorToast]);

  const deleteWishlistPurchase = useCallback(async (id: string) => {
    const ok = await withErrorToast(async () => { await api.deleteWishlistPurchase(id); return true; }, 'remover item da lista');
    if (ok) setAllWishlistPurchases((prev) => prev.filter((item) => item.id !== id));
  }, [withErrorToast]);

  const addCategory = useCallback(async (cat: ExpenseCategory) => {
    const ok = await withErrorToast(async () => { await api.addCategory(cat); return true; }, 'criar categoria');
    if (ok) setCategories((prev) => (prev.some((c) => c.name === cat.name) ? prev : [...prev, cat]));
  }, [withErrorToast]);

  const updateCategory = useCallback(async (name: string, patch: Partial<ExpenseCategory>) => {
    const ok = await withErrorToast(async () => { await api.updateCategory(name, patch); return true; }, 'atualizar categoria');
    if (ok) {
      const newName = patch.name ?? name;
      setCategories((prev) => prev.map((c) => (c.name === name ? { ...c, ...patch, name: newName } : c)));
      if (newName !== name) {
        setExpenses((prev) => prev.map((e) => (e.category === name ? { ...e, category: newName } : e)));
      }
    }
  }, [withErrorToast]);

  const deleteCategory = useCallback(async (name: string) => {
    const ok = await withErrorToast(async () => { await api.deleteCategory(name); return true; }, 'remover categoria');
    if (ok) {
      setCategories((prev) => prev.filter((c) => c.name !== name));
      setExpenses((prev) => prev.map((e) => (e.category === name ? { ...e, category: undefined } : e)));
    }
  }, [withErrorToast]);

  // ---- Wishlist debts ----
  const addWishlistDebt = useCallback(async (d: Omit<WishlistDebt, 'id' | 'createdAt'>) => {
    const created = await withErrorToast(() => api.addWishlistDebt(d), 'adicionar dívida à lista');
    if (created) setWishlistDebts((prev) => [...prev, created]);
  }, [withErrorToast]);

  const updateWishlistDebt = useCallback(async (d: WishlistDebt) => {
    const updated = await withErrorToast(() => api.updateWishlistDebt(d), 'atualizar dívida');
    if (updated) setWishlistDebts((prev) => prev.map((x) => (x.id === d.id ? updated : x)));
  }, [withErrorToast]);

  const deleteWishlistDebt = useCallback(async (id: string) => {
    const snapshot = wishlistDebts.find((x) => x.id === id);
    const ok = await withErrorToast(async () => { await api.deleteWishlistDebt(id); return true; }, 'remover dívida');
    if (ok) {
      setWishlistDebts((prev) => prev.filter((x) => x.id !== id));
      if (snapshot) {
        toast('Dívida removida', {
          description: snapshot.name,
          duration: 5000,
          action: {
            label: 'Desfazer',
            onClick: async () => {
              const restored = await withErrorToast(
                () => api.addWishlistDebt({
                  name: snapshot.name, amount: snapshot.amount, notes: snapshot.notes,
                  priority: snapshot.priority, isPaid: snapshot.isPaid, targetDate: snapshot.targetDate,
                }),
                'restaurar dívida',
              );
              if (restored) setWishlistDebts((prev) => [...prev, restored]);
            },
          },
        });
      }
    }
  }, [wishlistDebts, withErrorToast]);

  const expenseCountByGroup = useMemo(() => {
    const counts: Record<string, number> = {};
    expenses.forEach((e) => {
      if (e.groupName) counts[e.groupName] = (counts[e.groupName] || 0) + 1;
    });
    return counts;
  }, [expenses]);

  // Contagem total (todos os meses/anos) por perfil — usado no diálogo de
  // exclusão pra avisar quantos registros vão em cascata
  const countsByProfile = useMemo(() => {
    const out: Record<string, { expenses: number; incomes: number }> = {};
    for (const p of profiles) out[p.id] = { expenses: 0, incomes: 0 };
    for (const e of expenses) if (out[e.profileId]) out[e.profileId].expenses++;
    for (const i of incomes) if (out[i.profileId]) out[i.profileId].incomes++;
    return out;
  }, [profiles, expenses, incomes]);

  const hasDataInCurrentMonth = useMemo(
    () => filteredExpenses.length > 0 || filteredIncomes.length > 0,
    [filteredExpenses, filteredIncomes],
  );

  const previousMonthData = useMemo(() => {
    const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
    const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
    const prevExpenses = expenses.filter((e) => {
      const matchMonth = e.month === prevMonth && e.year === prevYear;
      const matchProfile = selectedProfileId === 'all' || e.profileId === selectedProfileId;
      return matchMonth && matchProfile;
    });
    const prevIncomes = incomes.filter((i) => {
      const matchMonth = i.month === prevMonth && i.year === prevYear;
      const matchProfile = selectedProfileId === 'all' || i.profileId === selectedProfileId;
      return matchMonth && matchProfile;
    });
    return { expenses: prevExpenses, incomes: prevIncomes, hasData: prevExpenses.length > 0 || prevIncomes.length > 0 };
  }, [expenses, incomes, selectedMonth, selectedYear, selectedProfileId]);

  const copyFromPreviousMonth = useCallback(async () => {
    const result = await withErrorToast(
      () => api.copyPreviousMonth(selectedMonth, selectedYear, selectedProfileId),
      'copiar mês anterior',
    );
    if (result) {
      await reloadAll();
      toast.success(`Copiado: ${result.copiedExpenses} despesas, ${result.copiedIncomes} rendas`);
    }
  }, [selectedMonth, selectedYear, selectedProfileId, reloadAll, withErrorToast]);

  const replicateFromPreviousMonth = useCallback(async () => {
    const result = await withErrorToast(
      () => api.replicatePreviousMonth(selectedMonth, selectedYear, selectedProfileId),
      'replicar mês anterior',
    );
    if (result) {
      await reloadAll();
      const parts = [`${result.inserted} despesa(s) replicada(s)`];
      if (result.skipped > 0) parts.push(`${result.skipped} parcelamento(s) já quitado(s) ignorado(s)`);
      toast.success('Mês replicado', { description: parts.join(' · ') });
    }
  }, [selectedMonth, selectedYear, selectedProfileId, reloadAll, withErrorToast]);

  const saveData = useCallback(() => {
    setIsSaving(true);
    api.markSaved()
      .then((r) => { setLastSaved(new Date(r.lastSaved)); setHasUnsavedChanges(false); })
      .catch((err) => toast.error('Não foi possível marcar o save', { description: String(err) }))
      .finally(() => setIsSaving(false));
    return true;
  }, []);

  return {
    // Data
    expenses: filteredExpenses,
    allExpenses: expenses,
    incomes: filteredIncomes,
    allIncomes: incomes,
    profiles,

    // Selection
    selectedProfileId,
    setSelectedProfileId,
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    setSelectedYear,

    // Calculations
    totalIncome,
    totalExpenses,
    totalPaid,
    totalPending,
    salaryCommitment,
    balance,
    expensesByDueDay,
    expensesByDueDateStatus,
    totalByDueDay,
    upcomingDebtEndings,
    financialHealth,

    // Actions
    toggleExpenseStatus,
    addExpense,
    deleteExpense,
    updateExpense,
    moveExpenseDueDay,
    addIncome,
    deleteIncome,
    updateIncome,
    addProfile,
    deleteProfile,
    getProfileById,

    // Debt groups
    debtGroups,
    debtGroupColors,
    addDebtGroup,
    editDebtGroup,
    deleteDebtGroup,
    expenseCountByGroup,

    // Profile counts (for delete-safety UI)
    countsByProfile,

    // Categories (custom)
    categories,
    addCategory,
    updateCategory,
    deleteCategory,

    // Wishlist debts (dívidas antigas a quitar)
    wishlistDebts,
    addWishlistDebt,
    updateWishlistDebt,
    deleteWishlistDebt,
    wishlistPurchases,
    addWishlistPurchase,
    updateWishlistPurchase,
    deleteWishlistPurchase,

    // Copy
    hasDataInCurrentMonth,
    hasPreviousMonthData: previousMonthData.hasData,
    copyFromPreviousMonth,
    replicateFromPreviousMonth,

    // Save
    saveData,
    isSaving,
    lastSaved,
    hasUnsavedChanges,

    // API state
    isLoading,
    apiError,
    reloadAll,
  };
}
