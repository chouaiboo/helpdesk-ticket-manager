<?php
namespace App\Http\Requests;
use Illuminate\Foundation\Http\FormRequest;
class StoreKbArticleRequest extends FormRequest {
    public function authorize(): bool { return true; }
    public function rules(): array { return ['title'=>['required','string','max:255'],'body'=>['required','string'],'category'=>['nullable','string','max:100'],'state'=>['nullable','in:draft,in_review,published,archived']]; }
    
}
