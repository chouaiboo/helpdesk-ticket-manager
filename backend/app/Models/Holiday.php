<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Holiday extends Model { protected $fillable=['business_calendar_id','name','date']; protected function casts():array{return ['date'=>'date'];} public function calendar(){return $this->belongsTo(BusinessCalendar::class,'business_calendar_id');} }
