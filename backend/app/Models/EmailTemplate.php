<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class EmailTemplate extends Model { protected $fillable=['event','subject','body','is_active']; protected function casts():array{return ['is_active'=>'boolean'];} }
