<?php

namespace App\Http\Requests;

use App\Domain\Tickets\TicketPriority;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTicketRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'description' => ['sometimes', 'required', 'string', 'max:10000'],
            'category_id' => ['sometimes', 'required', 'integer', 'exists:categories,id'],
            'priority' => ['sometimes', 'required', Rule::enum(TicketPriority::class)],
        ];
    }
}
