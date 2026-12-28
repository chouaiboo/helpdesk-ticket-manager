<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('assignment_groups', function (Blueprint $t) { $t->id(); $t->string('name')->unique(); $t->text('description')->nullable(); $t->boolean('is_active')->default(true); $t->timestamps(); });
        Schema::create('assignment_group_user', function (Blueprint $t) { $t->foreignId('assignment_group_id')->constrained()->cascadeOnDelete(); $t->foreignId('user_id')->constrained()->cascadeOnDelete(); $t->timestamp('last_assigned_at')->nullable(); $t->primary(['assignment_group_id','user_id']); $t->timestamps(); });
        Schema::create('categories', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('subcategory')->nullable(); $t->string('applies_to')->nullable(); $t->boolean('is_active')->default(true); $t->unique(['name','subcategory']); $t->timestamps(); });
        Schema::create('business_calendars', function (Blueprint $t) { $t->id(); $t->string('name')->unique(); $t->json('working_days'); $t->time('start_time')->default('09:00:00'); $t->time('end_time')->default('17:00:00'); $t->string('timezone')->default('Africa/Casablanca'); $t->boolean('is_default')->default(false); $t->timestamps(); });
        Schema::create('holidays', function (Blueprint $t) { $t->id(); $t->foreignId('business_calendar_id')->constrained()->cascadeOnDelete(); $t->string('name'); $t->date('date'); $t->unique(['business_calendar_id','date']); $t->timestamps(); });
        Schema::create('sla_definitions', function (Blueprint $t) { $t->id(); $t->enum('type',['incident','service_request','problem','change']); $t->unsignedTinyInteger('priority'); $t->unsignedInteger('response_minutes'); $t->unsignedInteger('resolution_minutes'); $t->boolean('pause_on_hold')->default(true); $t->foreignId('business_calendar_id')->nullable()->constrained()->nullOnDelete(); $t->boolean('is_active')->default(true); $t->unique(['type','priority']); $t->timestamps(); });
        Schema::create('email_templates', function (Blueprint $t) { $t->id(); $t->string('event')->unique(); $t->string('subject'); $t->text('body'); $t->boolean('is_active')->default(true); $t->timestamps(); });
        Schema::create('system_configs', function (Blueprint $t) { $t->id(); $t->string('key')->unique(); $t->json('value'); $t->timestamps(); });
    }
    public function down(): void { foreach (['system_configs','email_templates','sla_definitions','holidays','business_calendars','categories','assignment_group_user','assignment_groups'] as $t) Schema::dropIfExists($t); }
};
