<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('kb_articles', function (Blueprint $t) { $t->id(); $t->string('title'); $t->longText('body'); $t->string('category')->nullable()->index(); $t->enum('state',['draft','in_review','published','archived'])->default('draft')->index(); $t->foreignId('author_id')->constrained('users')->cascadeOnDelete(); $t->unsignedInteger('views')->default(0); $t->unsignedInteger('helpful_count')->default(0); $t->softDeletes(); $t->timestamps(); });
        Schema::create('kb_comments', function (Blueprint $t) { $t->id(); $t->foreignId('kb_article_id')->constrained()->cascadeOnDelete(); $t->foreignId('user_id')->constrained()->cascadeOnDelete(); $t->text('body'); $t->timestamps(); });
        Schema::create('kb_flags', function (Blueprint $t) { $t->id(); $t->foreignId('kb_article_id')->constrained()->cascadeOnDelete(); $t->foreignId('user_id')->constrained()->cascadeOnDelete(); $t->string('reason'); $t->timestamps(); });
        Schema::create('kb_article_ticket', function (Blueprint $t) { $t->foreignId('kb_article_id')->constrained()->cascadeOnDelete(); $t->foreignId('ticket_id')->constrained()->cascadeOnDelete(); $t->primary(['kb_article_id','ticket_id']); $t->timestamps(); });
        Schema::create('saved_filters', function (Blueprint $t) { $t->id(); $t->foreignId('user_id')->constrained()->cascadeOnDelete(); $t->string('name'); $t->json('filters'); $t->boolean('is_shared')->default(false); $t->timestamps(); });
    }
    public function down(): void { foreach (['saved_filters','kb_article_ticket','kb_flags','kb_comments','kb_articles'] as $t) Schema::dropIfExists($t); }
};
