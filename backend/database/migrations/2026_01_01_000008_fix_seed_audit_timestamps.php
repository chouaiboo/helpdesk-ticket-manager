<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
return new class extends Migration {
    public function up(): void {
        // Seeded 'created' audit rows were stamped at insert time, not ticket time.
        DB::table('tickets')->orderBy('id')->chunkById(200, function ($tickets) {
            foreach ($tickets as $t) {
                DB::table('ticket_audits')->where('ticket_id', $t->id)->where('field', 'created')
                    ->update(['created_at' => $t->created_at]);
            }
        });
    }
    public function down(): void {}
};
