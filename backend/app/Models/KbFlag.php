<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class KbFlag extends Model { protected $fillable=['kb_article_id','user_id','reason']; public function user(){return $this->belongsTo(User::class);} }
