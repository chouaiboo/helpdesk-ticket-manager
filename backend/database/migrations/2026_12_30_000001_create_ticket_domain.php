<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->timestamps();
        });

        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();
            $table->string('title', 200);
            $table->text('description');
            $table->string('status', 24)->default('open');
            $table->string('priority', 16);
            $table->timestamp('due_at')->nullable();
            $table->timestamps();
            $table->index(['category_id', 'created_at', 'id'], 'tickets_category_created_idx');
            $table->index(['status', 'created_at', 'id'], 'tickets_status_created_idx');
            $table->index(['priority', 'created_at', 'id'], 'tickets_priority_created_idx');
        });

        Schema::create('ticket_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->string('event', 40);
            $table->string('detail', 120)->nullable();
            $table->timestamp('created_at');
            $table->index(['ticket_id', 'created_at'], 'ticket_events_ticket_created_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ticket_events');
        Schema::dropIfExists('tickets');
        Schema::dropIfExists('categories');
    }
};
