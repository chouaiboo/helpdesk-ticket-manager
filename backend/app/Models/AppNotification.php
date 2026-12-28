<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class AppNotification extends Model {
    public $timestamps = false;
    protected $fillable = ['user_id','type','title','body','ticket_id','read_at','created_at'];
    protected function casts(): array { return ['read_at'=>'datetime','created_at'=>'datetime']; }
    public function ticket() { return $this->belongsTo(Ticket::class); }
    /** Notify a user (never yourself). Failures never break the request. */
    public static function notify(?int $userId, string $type, string $title, ?string $body = null, ?int $ticketId = null): void {
        if (!$userId || $userId === auth()->id()) return;
        try {
            self::create(['user_id'=>$userId,'type'=>$type,'title'=>$title,'body'=>$body,
                'ticket_id'=>$ticketId,'created_at'=>now()]);
        } catch (\Throwable) {}
    }
}
