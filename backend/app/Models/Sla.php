<?php

namespace App\Models;

use App\Enums\Priorite;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/** Délai de résolution (en heures) pour une priorité. */
#[Fillable(['priorite', 'heures'])]
class Sla extends Model
{
    protected function casts(): array
    {
        return ['priorite' => Priorite::class, 'heures' => 'integer'];
    }

    /** Date limite de résolution pour cette priorité, à partir de $debut. */
    public static function echeance(Priorite $priorite, Carbon $debut): Carbon
    {
        $heures = self::where('priorite', $priorite)->value('heures') ?? $priorite->heuresParDefaut();

        return $debut->copy()->addHours($heures);
    }
}
