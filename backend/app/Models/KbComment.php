<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class KbComment extends Model { protected $fillable=['kb_article_id','user_id','body']; public function user(){return $this->belongsTo(User::class);} public function article(){return $this->belongsTo(KbArticle::class,'kb_article_id');} }
