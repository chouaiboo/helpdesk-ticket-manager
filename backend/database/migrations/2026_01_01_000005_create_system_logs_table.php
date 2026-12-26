<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('system_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('action')->index();
            $t->string('entity')->nullable()->index();
            $t->unsignedBigInteger('entity_id')->nullable();
            $t->string('description');
            $t->json('details')->nullable();
            $t->string('ip_address', 45)->nullable();
            $t->timestamp('created_at')->nullable()->index();
        });
    }
    public function down(): void { Schema::dropIfExists('system_logs'); }
};
