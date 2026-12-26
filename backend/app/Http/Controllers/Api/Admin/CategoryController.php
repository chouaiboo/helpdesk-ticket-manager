<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class CategoryController extends Controller {
    private function rules(): array { return ['name'=>['required','string','max:100'],'subcategory'=>['nullable','string','max:100'],'applies_to'=>['nullable','string','max:50'],'is_active'=>['nullable','boolean']]; }
    public function index(): JsonResponse { return response()->json(['data'=>Category::latest('id')->get()]); }
    public function store(Request $request): JsonResponse {
        $item=Category::create($request->validate($this->rules()));
        return response()->json(['data'=>$item],201);
    }
    public function show(Category $item): JsonResponse { return response()->json(['data'=>$item]); }
    public function update(Request $request, Category $item): JsonResponse {
        $rules=array_map(fn($r)=>array_merge(['sometimes'],array_map(fn($x)=>is_string($x)&&str_starts_with($x,'unique:')?$x.','.$item->id:$x,array_filter($r,fn($x)=>$x!=='required'))),$this->rules());
        $item->update($request->validate($rules));
        return response()->json(['data'=>$item]);
    }
    public function destroy(Category $item): JsonResponse { $item->delete(); return response()->json(['message'=>'Deleted.']); }
}
