<?php
namespace App\Services;
/** Impact x urgency (1 = highest) -> priority 1 (critical) .. 5 (planning). */
class PriorityMatrix {
    private const MATRIX = [1=>[1=>1,2=>2,3=>3], 2=>[1=>2,2=>3,3=>4], 3=>[1=>3,2=>4,3=>5]];
    public static function priority(int $impact, int $urgency): int {
        $impact=max(1,min(3,$impact)); $urgency=max(1,min(3,$urgency));
        return self::MATRIX[$impact][$urgency];
    }
}
