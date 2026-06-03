<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Transaction;
use Illuminate\Support\Carbon;

class TransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Transaction::query();

        if ($request->has('type') && in_array($request->type, ['income', 'expense'])) {
            $query->where('type', $request->type);
        }

        if ($request->has('category') && $request->category !== '') {
            $query->where('category', $request->category);
        }

        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('notes', 'like', "%{$search}%");
            });
        }

        $transactions = $query->orderBy('date', 'desc')
                             ->orderBy('created_at', 'desc')
                             ->get();

        return response()->json($transactions);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
            'type' => 'required|string|in:income,expense',
            'category' => 'required|string|max:255',
            'date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $transaction = Transaction::create($validated);

        return response()->json($transaction, 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Transaction $transaction)
    {
        return response()->json($transaction);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Transaction $transaction)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01',
            'type' => 'required|string|in:income,expense',
            'category' => 'required|string|max:255',
            'date' => 'required|date',
            'notes' => 'nullable|string',
        ]);

        $transaction->update($validated);

        return response()->json($transaction);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Transaction $transaction)
    {
        $transaction->delete();

        return response()->json(['message' => 'Transaction deleted successfully']);
    }

    /**
     * Get statistics summary.
     */
    public function summary()
    {
        $transactions = Transaction::all();

        $totalIncome = $transactions->where('type', 'income')->sum('amount');
        $totalExpense = $transactions->where('type', 'expense')->sum('amount');
        $balance = $totalIncome - $totalExpense;

        // Group expenses by category
        $categoryBreakdown = [];
        $expenses = $transactions->where('type', 'expense');
        $groupedExpenses = $expenses->groupBy('category');

        foreach ($groupedExpenses as $category => $items) {
            $sum = $items->sum('amount');
            $categoryBreakdown[] = [
                'category' => $category,
                'amount' => $sum,
                'percentage' => $totalExpense > 0 ? round(($sum / $totalExpense) * 100, 1) : 0
            ];
        }

        // Sort categories by amount descending
        usort($categoryBreakdown, function ($a, $b) {
            return $b['amount'] <=> $a['amount'];
        });

        // Group transactions by month for trend chart (last 6 months)
        $trends = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthStart = Carbon::now()->subMonths($i)->startOfMonth();
            $monthEnd = Carbon::now()->subMonths($i)->endOfMonth();
            $monthLabel = $monthStart->format('M Y');

            $monthTransactions = $transactions->filter(function ($t) use ($monthStart, $monthEnd) {
                $tDate = Carbon::parse($t->date);
                return $tDate->between($monthStart, $monthEnd);
            });

            $trends[] = [
                'label' => $monthLabel,
                'income' => (float) $monthTransactions->where('type', 'income')->sum('amount'),
                'expense' => (float) $monthTransactions->where('type', 'expense')->sum('amount'),
            ];
        }

        return response()->json([
            'metrics' => [
                'total_income' => (float) $totalIncome,
                'total_expense' => (float) $totalExpense,
                'balance' => (float) $balance,
            ],
            'categories' => $categoryBreakdown,
            'trends' => $trends
        ]);
    }
}
