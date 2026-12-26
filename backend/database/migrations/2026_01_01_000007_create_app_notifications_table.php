<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('app_notifications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('type')->index();
            $t->string('title');
            $t->string('body')->nullable();
            $t->foreignId('ticket_id')->nullable()->constrained()->cascadeOnDelete();
            $t->timestamp('read_at')->nullable();
            $t->timestamp('created_at')->nullable()->index();
        });
    }
    public function down(): void { Schema::dropIfExists('app_notifications'); }
};
