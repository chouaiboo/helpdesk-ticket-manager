<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\SlaDefinition;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class SlaDefinitionController extends Controller {
    private function rules(): array { return ['type'=>['required','in:incident,service_request,problem,change'],'priority'=>['required','integer','between:1,5'],'response_minutes'=>['required','integer','min:1'],'resolution_minutes'=>['required','integer','min:1'],'pause_on_hold'=>['nullable','boolean'],'business_calendar_id'=>['nullable','exists:business_calendars,id'],'is_active'=>['nullable','boolean']]; }
    public function index(): JsonResponse { return response()->json(['data'=>SlaDefinition::latest('id')->get()]); }
    public function store(Request $request): JsonResponse {
        $item=SlaDefinition::create($request->validate($this->rules()));
        return response()->json(['data'=>$item],201);
    }
    public function show(SlaDefinition $item): JsonResponse { return response()->json(['data'=>$item]); }
    public function update(Request $request, SlaDefinition $item): JsonResponse {
        $rules=array_map(fn($r)=>array_merge(['sometimes'],array_map(fn($x)=>is_string($x)&&str_starts_with($x,'unique:')?$x.','.$item->id:$x,array_filter($r,fn($x)=>$x!=='required'))),$this->rules());
        $item->update($request->validate($rules));
        return response()->json(['data'=>$item]);
    }
    public function destroy(SlaDefinition $item): JsonResponse { $item->delete(); return response()->json(['message'=>'Deleted.']); }
}
