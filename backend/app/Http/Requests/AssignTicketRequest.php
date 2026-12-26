<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class AssignTicketRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['assigned_to'=>['nullable','exists:users,id'],'group_id'=>['nullable','exists:assignment_groups,id'],'strategy'=>['nullable','in:manual,round_robin']]; }
    
}
