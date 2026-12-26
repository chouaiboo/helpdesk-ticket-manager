<?php
namespace App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Controller;
use App\Models\SystemConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
class ConfigController extends Controller {
    public const DEFAULTS=[
        'priorities'=>[
            ['value'=>1,'label'=>'Critical','color'=>'#dc2626'],['value'=>2,'label'=>'High','color'=>'#ea580c'],
            ['value'=>3,'label'=>'Moderate','color'=>'#ca8a04'],['value'=>4,'label'=>'Low','color'=>'#2563eb'],
            ['value'=>5,'label'=>'Planning','color'=>'#6b7280']],
        'states'=>[
            ['value'=>'new','label'=>'New'],['value'=>'assigned','label'=>'Assigned'],
            ['value'=>'in_progress','label'=>'In Progress'],['value'=>'on_hold','label'=>'On Hold'],
            ['value'=>'resolved','label'=>'Resolved'],['value'=>'closed','label'=>'Closed'],
            ['value'=>'cancelled','label'=>'Cancelled']],
    ];
    public function show(string $key): JsonResponse {
        abort_unless(isset(self::DEFAULTS[$key]),404);
        $config=SystemConfig::where('key',$key)->first();
        return response()->json(['data'=>['key'=>$key,'value'=>$config?->value ?? self::DEFAULTS[$key]]]);
    }
    public function update(Request $request, string $key): JsonResponse {
        abort_unless(isset(self::DEFAULTS[$key]),404);
        $data=$request->validate(['value'=>['required','array'],'value.*.value'=>['required'],'value.*.label'=>['required','string']]);
        $config=SystemConfig::updateOrCreate(['key'=>$key],['value'=>$data['value']]);
        return response()->json(['data'=>['key'=>$key,'value'=>$config->value]]);
    }
}
