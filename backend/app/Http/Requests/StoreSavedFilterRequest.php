<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class StoreSavedFilterRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['name'=>['required','string','max:100'],'filters'=>['required','array'],'is_shared'=>['nullable','boolean']]; }
    
}
