<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class TransitionTicketRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['state'=>['required','in:new,assigned,in_progress,on_hold,resolved,closed,cancelled'],'note'=>['nullable','string','max:2000']]; }
    
}
