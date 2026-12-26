<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Attachment extends Model { protected $fillable=['ticket_id','uploaded_by','original_name','path','mime_type','size']; public function ticket(){return $this->belongsTo(Ticket::class);} public function uploader(){return $this->belongsTo(User::class,'uploaded_by');} }
