<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSavedFilterRequest;
use App\Http\Requests\UpdateSavedFilterRequest;
use App\Models\SavedFilter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class SavedFilterController extends Controller {
    private function present(SavedFilter $f): array {
        return ['id'=>$f->id,'name'=>$f->name,'filters'=>$f->filters,'is_shared'=>(bool)$f->is_shared,'user_id'=>$f->user_id,'created_at'=>$f->created_at?->toIso8601String()];
    }
    public function index(Request $request): JsonResponse {
        $filters=SavedFilter::where(fn($q)=>$q->where('user_id',$request->user()->id)->orWhere('is_shared',true))->latest()->get();
        return response()->json(['data'=>$filters->map(fn($f)=>$this->present($f))]);
    }
    public function store(StoreSavedFilterRequest $request): JsonResponse {
        $filter=SavedFilter::create([...$request->validated(),'user_id'=>$request->user()->id]);
        return response()->json(['data'=>$this->present($filter)],201);
    }
    public function show(Request $request, SavedFilter $savedFilter): JsonResponse {
        abort_unless($savedFilter->user_id===$request->user()->id || $savedFilter->is_shared,403);
        return response()->json(['data'=>$this->present($savedFilter)]);
    }
    public function update(UpdateSavedFilterRequest $request, SavedFilter $savedFilter): JsonResponse {
        abort_unless($savedFilter->user_id===$request->user()->id || $request->user()->isAdmin(),403);
        $savedFilter->update($request->validated());
        return response()->json(['data'=>$this->present($savedFilter)]);
    }
    public function destroy(Request $request, SavedFilter $savedFilter): JsonResponse {
        abort_unless($savedFilter->user_id===$request->user()->id || $request->user()->isAdmin(),403);
        $savedFilter->delete();
        return response()->json(['message'=>'Saved filter deleted.']);
    }
}
