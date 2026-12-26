<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class TicketAudit extends Model { public $timestamps=false; protected $fillable=['ticket_id','user_id','field','old_value','new_value','created_at']; protected function casts():array{return ['created_at'=>'datetime'];} public function user(){return $this->belongsTo(User::class);} public function ticket(){return $this->belongsTo(Ticket::class);} }
