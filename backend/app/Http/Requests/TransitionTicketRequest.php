<?php

namespace App\Http\Requests;

use App\Domain\Tickets\TicketStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransitionTicketRequest extends FormRequest
{
    public function rules(): array
    {
        return ['status' => ['required', Rule::enum(TicketStatus::class)]];
    }
}
