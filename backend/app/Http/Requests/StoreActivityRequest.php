<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class StoreActivityRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['body'=>['required','string','max:10000'],'visibility'=>['required','in:internal,customer']]; }
    
}
