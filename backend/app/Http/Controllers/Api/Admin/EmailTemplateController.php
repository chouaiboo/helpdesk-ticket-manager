<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\EmailTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class EmailTemplateController extends Controller {
    private function rules(): array { return ['event'=>['required','string','max:100','unique:email_templates,event'],'subject'=>['required','string','max:255'],'body'=>['required','string'],'is_active'=>['nullable','boolean']]; }
    public function index(): JsonResponse { return response()->json(['data'=>EmailTemplate::latest('id')->get()]); }
    public function store(Request $request): JsonResponse {
        $item=EmailTemplate::create($request->validate($this->rules()));
        return response()->json(['data'=>$item],201);
    }
    public function show(EmailTemplate $item): JsonResponse { return response()->json(['data'=>$item]); }
    public function update(Request $request, EmailTemplate $item): JsonResponse {
        $rules=array_map(fn($r)=>array_merge(['sometimes'],array_map(fn($x)=>is_string($x)&&str_starts_with($x,'unique:')?$x.','.$item->id:$x,array_filter($r,fn($x)=>$x!=='required'))),$this->rules());
        $item->update($request->validate($rules));
        return response()->json(['data'=>$item]);
    }
    public function destroy(EmailTemplate $item): JsonResponse { $item->delete(); return response()->json(['message'=>'Deleted.']); }
}
