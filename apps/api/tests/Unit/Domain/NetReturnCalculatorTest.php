<?php

namespace Tests\Unit\Domain;

use App\Domain\Pricing\NetReturnCalculator;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class NetReturnCalculatorTest extends TestCase
{
    public function test_matches_the_prd_worked_example(): void
    {
        $r = (new NetReturnCalculator)->calculate(500, 22, ['transport' => 1000, 'handling' => 300, 'packaging' => 200]);

        $this->assertSame('11000.00', $r['gross_revenue']);
        $this->assertSame('1500.00', $r['total_costs']);
        $this->assertSame('9500.00', $r['estimated_net_return']);
        $this->assertSame('19.00', $r['estimated_net_per_unit']);
    }

    public function test_matches_the_f3_offer_screen(): void
    {
        $r = (new NetReturnCalculator)->calculate(300, '19.50', ['transport' => 360, 'packaging' => 90, 'handling' => 30]);

        $this->assertSame('5370.00', $r['estimated_net_return']);
        $this->assertSame('17.90', $r['estimated_net_per_unit']);
    }

    public function test_rejects_zero_quantity(): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new NetReturnCalculator)->calculate(0, 10);
    }

    public function test_rejects_negative_costs(): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new NetReturnCalculator)->calculate(10, 10, ['transport' => -1]);
    }
}
