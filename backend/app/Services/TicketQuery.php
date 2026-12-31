<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Ticket;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class TicketQuery
{
    public function paginate(array $filters): LengthAwarePaginator
    {
        $query = Ticket::query()->with('category');
        foreach (['status', 'priority', 'category_id'] as $field) {
            if (isset($filters[$field])) {
                $query->where($field, $filters[$field]);
            }
        }

        return $query->orderByDesc('created_at')->orderByDesc('id')
            ->paginate($filters['per_page'] ?? 20)->withQueryString();
    }

    public function summary(): array
    {
        $counts = Ticket::query()->selectRaw('status, COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return [
            'total' => (int) $counts->sum(),
            'open' => (int) ($counts['open'] ?? 0),
            'in_progress' => (int) ($counts['in_progress'] ?? 0),
            'waiting' => (int) ($counts['waiting'] ?? 0),
            'resolved' => (int) ($counts['resolved'] ?? 0),
            'closed' => (int) ($counts['closed'] ?? 0),
        ];
    }

    public function categories(): Collection
    {
        return Cache::remember('northdesk:categories:v1', 300, fn () => Category::query()->orderBy('name')->get());
    }
}
