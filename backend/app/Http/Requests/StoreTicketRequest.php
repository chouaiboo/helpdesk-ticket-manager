<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class StoreTicketRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['type'=>['required','in:incident,service_request,problem,change'],
'short_description'=>['required','string','max:255'],'description'=>['nullable','string'],
'category'=>['nullable','string','max:100'],'subcategory'=>['nullable','string','max:100'],
'impact'=>['required','integer','between:1,3'],'urgency'=>['required','integer','between:1,3'],
'channel'=>['nullable','in:portal,email,phone,chat,api'],
'caller_id'=>['nullable','exists:users,id'],'assigned_to_id'=>['nullable','exists:users,id'],
'assignment_group_id'=>['nullable','exists:assignment_groups,id']]; }
    
}
