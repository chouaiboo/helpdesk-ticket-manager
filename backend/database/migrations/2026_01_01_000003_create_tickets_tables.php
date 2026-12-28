<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('tickets', function (Blueprint $t) {
            $t->id(); $t->string('number',16)->unique();
            $t->enum('type',['incident','service_request','problem','change'])->index();
            $t->string('short_description'); $t->text('description')->nullable();
            $t->string('category')->nullable()->index(); $t->string('subcategory')->nullable();
            $t->unsignedTinyInteger('impact')->default(2); $t->unsignedTinyInteger('urgency')->default(2);
            $t->unsignedTinyInteger('priority')->default(3)->index();
            $t->enum('state',['new','assigned','in_progress','on_hold','resolved','closed','cancelled'])->default('new')->index();
            $t->enum('channel',['portal','email','phone','chat','api'])->default('portal');
            $t->foreignId('caller_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('assigned_to_id')->nullable()->constrained('users')->nullOnDelete();
            $t->foreignId('assignment_group_id')->nullable()->constrained()->nullOnDelete();
            $t->timestamp('sla_response_due_at')->nullable(); $t->timestamp('sla_resolution_due_at')->nullable();
            $t->boolean('response_breached')->default(false); $t->boolean('resolution_breached')->default(false);
            $t->boolean('sla_paused')->default(false); $t->unsignedInteger('paused_seconds')->default(0);
            $t->timestamp('pause_started_at')->nullable(); $t->timestamp('first_response_at')->nullable();
            $t->timestamp('resolved_at')->nullable(); $t->timestamp('closed_at')->nullable(); $t->timestamp('escalated_at')->nullable();
            $t->softDeletes(); $t->timestamps();
            $t->index(['state','priority']); $t->index(['assignment_group_id','state']);
        });
        Schema::create('ticket_activities', function (Blueprint $t) { $t->id(); $t->foreignId('ticket_id')->constrained()->cascadeOnDelete(); $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete(); $t->enum('visibility',['internal','customer'])->default('customer'); $t->string('kind')->default('comment'); $t->text('body'); $t->timestamps(); });
        Schema::create('ticket_audits', function (Blueprint $t) { $t->id(); $t->foreignId('ticket_id')->constrained()->cascadeOnDelete(); $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete(); $t->string('field'); $t->text('old_value')->nullable(); $t->text('new_value')->nullable(); $t->timestamp('created_at')->nullable(); });
        Schema::create('attachments', function (Blueprint $t) { $t->id(); $t->foreignId('ticket_id')->constrained()->cascadeOnDelete(); $t->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete(); $t->string('original_name'); $t->string('path'); $t->string('mime_type')->nullable(); $t->unsignedBigInteger('size'); $t->timestamps(); });
    }
    public function down(): void { foreach (['attachments','ticket_audits','ticket_activities','tickets'] as $t) Schema::dropIfExists($t); }
};
