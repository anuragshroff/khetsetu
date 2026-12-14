<?php

namespace Tests\Unit\Domain;

use App\Domain\Matching\MatchScorer;
use PHPUnit\Framework\TestCase;

class MatchScorerTest extends TestCase
{
    public function test_quantity_compatibility_per_prd(): void
    {
        $this->assertSame(60.0, MatchScorer::quantityCompatibility(300, 500));
        $this->assertSame(100.0, MatchScorer::quantityCompatibility(800, 500));
    }

    public function test_weighted_ranking_formula(): void
    {
        $scorer = new MatchScorer(['q' => 0.30, 'd' => 0.25, 't' => 0.20, 'p' => 0.15, 'r' => 0.10]);

        $this->assertSame(75.5, $scorer->score(['q' => 60, 'd' => 100, 't' => 80, 'p' => 50, 'r' => 90]));
        $this->assertSame(100.0, $scorer->score(['q' => 100, 'd' => 100, 't' => 100, 'p' => 100, 'r' => 100]));
    }
}
