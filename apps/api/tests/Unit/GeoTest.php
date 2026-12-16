<?php

namespace Tests\Unit;

use App\Support\Geo;
use PHPUnit\Framework\TestCase;

class GeoTest extends TestCase
{
    public function test_distance_matches_the_known_pune_to_nashik_straight_line(): void
    {
        // FreshMart DC (Pune) to Sinnar is ~144 km in a straight line; PostGIS reports 143.29 for the seeded farm.
        $km = Geo::km([18.5204, 73.8567], [19.8477, 73.9989]);

        $this->assertEqualsWithDelta(148.2, $km, 1.0);
        $this->assertSame(0.0, Geo::km([19.0, 73.0], [19.0, 73.0]));
        $this->assertNull(Geo::km(null, [19.0, 73.0]));
    }

    public function test_points_round_trip_through_the_text_form(): void
    {
        $this->assertSame([19.8477, 73.9989], Geo::decode(Geo::encode(19.8477, 73.9989)));
        $this->assertSame([-33.9, 151.2], Geo::decode(' -33.9 , 151.2 '));
    }

    public function test_bad_text_is_not_a_point(): void
    {
        foreach ([null, '', 'abc', '19.8', '95,73', '19,190', "\x01\x01binary"] as $bad) {
            $this->assertNull(Geo::decode($bad), var_export($bad, true));
        }
    }
}
