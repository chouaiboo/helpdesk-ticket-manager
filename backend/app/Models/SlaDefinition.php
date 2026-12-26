<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class SlaDefinition extends Model { protected $fillable=['type','priority','response_minutes','resolution_minutes','pause_on_hold','business_calendar_id','is_active']; protected function casts():array{return ['priority'=>'integer','response_minutes'=>'integer','resolution_minutes'=>'integer','pause_on_hold'=>'boolean','is_active'=>'boolean'];} public function calendar(){return $this->belongsTo(BusinessCalendar::class,'business_calendar_id');} }
