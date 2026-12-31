<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('titre');
            $table->text('description');
            $table->string('priorite', 2)->index();
            $table->string('statut', 20)->default('nouveau')->index();
            $table->foreignId('demandeur_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('technicien_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('categorie_id')->constrained('categories')->restrictOnDelete();
            $table->foreignId('article_kb_id')->nullable()->constrained('articles_kb')->nullOnDelete();
            $table->dateTime('sla_echeance')->index();
            $table->dateTime('resolu_le')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
