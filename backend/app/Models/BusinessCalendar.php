<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class BusinessCalendar extends Model { protected $fillable=['name','working_days','start_time','end_time','timezone','is_default']; protected function casts():array{return ['working_days'=>'array','is_default'=>'boolean'];} public function holidays(){return $this->hasMany(Holiday::class);} public function slaDefinitions(){return $this->hasMany(SlaDefinition::class);} }
