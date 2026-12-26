<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class UpdateSavedFilterRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array {
        return ['name'=>['sometimes','string','max:100'],'filters'=>['sometimes','array'],'is_shared'=>['nullable','boolean']];
    }
}
