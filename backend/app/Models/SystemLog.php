<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class SystemLog extends Model {
    public $timestamps = false;
    protected $fillable = ['user_id','action','entity','entity_id','description','details','ip_address','created_at'];
    protected function casts(): array { return ['details'=>'array','created_at'=>'datetime']; }
    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public static function record(string $action, string $description, ?string $entity = null, ?int $entityId = null, array $details = [], ?int $userId = null): void {
        try {
            self::create([
                'user_id' => $userId ?? auth()->id(),
                'action' => $action,
                'entity' => $entity,
                'entity_id' => $entityId,
                'description' => $description,
                'details' => $details ?: null,
                'ip_address' => request()?->ip(),
                'created_at' => now(),
            ]);
        } catch (\Throwable) { /* logging must never break the request */ }
    }
}
