<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class SavedFilter extends Model { protected $fillable=['user_id','name','filters','is_shared']; protected function casts():array{return ['filters'=>'array','is_shared'=>'boolean'];} public function user(){return $this->belongsTo(User::class);} }
