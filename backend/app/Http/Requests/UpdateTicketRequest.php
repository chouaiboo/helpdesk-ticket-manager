<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class UpdateTicketRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['short_description'=>['sometimes','string','max:255'],'description'=>['nullable','string'],
'category'=>['nullable','string','max:100'],'subcategory'=>['nullable','string','max:100'],
'impact'=>['sometimes','integer','between:1,3'],'urgency'=>['sometimes','integer','between:1,3'],
'channel'=>['sometimes','in:portal,email,phone,chat,api'],
'assigned_to_id'=>['nullable','exists:users,id'],'assignment_group_id'=>['nullable','exists:assignment_groups,id']]; }
    
}
