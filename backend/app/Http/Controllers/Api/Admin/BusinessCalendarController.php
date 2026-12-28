<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\BusinessCalendar;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
class BusinessCalendarController extends Controller {
    private function rules(): array {
        return ['name'=>['required','string','max:100'],'working_days'=>['required','array'],
            'working_days.*'=>['integer','between:1,7'],'start_time'=>['required','date_format:H:i'],
            'end_time'=>['required','date_format:H:i','after:start_time'],'timezone'=>['nullable','timezone'],
            'is_default'=>['nullable','boolean'],
            'holidays'=>['nullable','array'],'holidays.*.name'=>['required_with:holidays','string'],
            'holidays.*.date'=>['required_with:holidays','date']];
    }
    public function index(): JsonResponse { return response()->json(['data'=>BusinessCalendar::with('holidays')->get()]); }
    public function store(Request $request): JsonResponse {
        $data=$request->validate($this->rules()); $holidays=$data['holidays'] ?? []; unset($data['holidays']);
        $calendar=DB::transaction(function () use ($data,$holidays) {
            if (!empty($data['is_default'])) BusinessCalendar::query()->update(['is_default'=>false]);
            $c=BusinessCalendar::create($data);
            foreach ($holidays as $h) $c->holidays()->create($h);
            return $c;
        });
        return response()->json(['data'=>$calendar->load('holidays')],201);
    }
    public function show(BusinessCalendar $businessCalendar): JsonResponse { return response()->json(['data'=>$businessCalendar->load('holidays')]); }
    public function update(Request $request, BusinessCalendar $businessCalendar): JsonResponse {
        $rules=array_map(fn($r)=>array_merge(['sometimes'],array_filter($r,fn($x)=>$x!=='required')),$this->rules());
        $data=$request->validate($rules); $holidays=$data['holidays'] ?? null; unset($data['holidays']);
        DB::transaction(function () use ($businessCalendar,$data,$holidays) {
            if (!empty($data['is_default'])) BusinessCalendar::where('id','!=',$businessCalendar->id)->update(['is_default'=>false]);
            $businessCalendar->update($data);
            if ($holidays!==null) { $businessCalendar->holidays()->delete(); foreach ($holidays as $h) $businessCalendar->holidays()->create($h); }
        });
        return response()->json(['data'=>$businessCalendar->load('holidays')]);
    }
    public function destroy(BusinessCalendar $businessCalendar): JsonResponse { $businessCalendar->delete(); return response()->json(['message'=>'Deleted.']); }
}
