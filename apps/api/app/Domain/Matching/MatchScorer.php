<?php

namespace App\Domain\Matching;

/**
 * PRD §14.4 initial ranking heuristic: S = 0.30Q + 0.25D + 0.20T + 0.15P + 0.10R.
 * Every input is normalised to 0–100. Weights are configurable via config/khetsetu.php.
 */
final class MatchScorer
{
    /** @param array{q: float, d: float, t: float, p: float, r: float}|null $weights */
    public function __construct(private ?array $weights = null)
    {
        $this->weights ??= config('khetsetu.matching.weights');
    }

    /** §14.5: supply / demand × 100, capped at 100. */
    public static function quantityCompatibility(float $supply, float $demand): float
    {
        if ($demand <= 0) {
            return 0.0;
        }

        return min(100.0, round($supply / $demand * 100, 2));
    }

    /** @param array{q: float, d: float, t: float, p: float, r: float} $inputs */
    public function score(array $inputs): float
    {
        $s = 0.0;
        foreach ($this->weights as $key => $weight) {
            $s += $weight * max(0.0, min(100.0, (float) ($inputs[$key] ?? 0)));
        }

        return round($s, 2);
    }
}
