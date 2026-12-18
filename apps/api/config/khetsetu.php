<?php

return [
    // First admin, created by AdminUserSeeder (admin has no sign-up). Local falls back to admin@khetsetu.test / password.
    'admin' => [
        'email' => env('ADMIN_EMAIL'),
        'password' => env('ADMIN_PASSWORD'),
        'name' => env('ADMIN_NAME', 'KhetSetu Admin'),
    ],

    'otp' => [
        'ttl' => (int) env('OTP_TTL_SECONDS', 300),
        'max_attempts' => 5,
        // Until an SMS provider adapter is wired, codes are written to the log.
        'log_only' => (bool) env('OTP_LOG_ONLY', true),
        // Demo sign-in for testers without SMS: these numbers (E.164, comma-separated) accept OTP_DEMO_CODE.
        // Off unless both are set. Only list seeded demo accounts, never a real person's number.
        'demo_phones' => array_values(array_filter(array_map('trim', explode(',', (string) env('OTP_DEMO_PHONES', ''))))),
        'demo_code' => env('OTP_DEMO_CODE'),
    ],

    'matching' => [
        'weights' => ['q' => 0.30, 'd' => 0.25, 't' => 0.20, 'p' => 0.15, 'r' => 0.10],
    ],

    // Rough cost of selling at a mandi yourself, used for "more than selling at …" comparisons (F3, F9).
    // net ₹/kg = modal ₹/kg − handling − distance × transport. Fitted to Nashik-district trips; tune per region.
    'mandi_costs' => [
        'handling_per_kg' => 1.00,          // commission, hamali, unloading
        'transport_per_kg_per_km' => 0.025, // small pickup, part load
    ],

    // Daily mandi prices from AGMARKNET, published on data.gov.in ("Current Daily Price of Various Commodities from
    // Various Markets (Mandi)"). Get a free key from your data.gov.in profile. Sync is off until DATA_GOV_IN_KEY is set.
    'agmarknet' => [
        'key' => env('DATA_GOV_IN_KEY'),
        'url' => env('AGMARKNET_URL', 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'),
        'states' => array_values(array_filter(array_map('trim', explode(',', (string) env('AGMARKNET_STATES', 'Maharashtra'))))),
        'page_size' => (int) env('AGMARKNET_PAGE_SIZE', 500),
        // Our crop code => AGMARKNET commodity names (matched exactly, ignoring case).
        'commodities' => [
            'TOM' => ['Tomato'],
            'ONI' => ['Onion'],
            'POT' => ['Potato'],
            'CHI' => ['Green Chilli'],
            'CAU' => ['Cauliflower'],
            'GRA' => ['Grapes'],
            'POM' => ['Pomegranate'],
        ],
        // Our market name => AGMARKNET market names. Feed rows for other markets are counted as unmapped and skipped,
        // because a market needs a location before distances and net prices work. Add the market and a line here.
        'markets' => [
            'Pune · Gultekdi' => ['Pune'],
            'Pune · Moshi' => ['Pune(Moshi)'],
            'Lasalgaon' => ['Lasalgaon', 'Lasalgaon(Niphad)', 'Lasalgaon(Vinchur)'],
            'Pimpalgaon' => ['Pimpalgaon', 'Pimpalgaon Baswant(Saykheda)'],
            'Nashik' => ['Nashik'],
            'Vashi (APMC Navi Mumbai)' => ['Mumbai', 'Vashi New Mumbai', 'Mumbai- Fruit Market'],
        ],
    ],

    // A farmer hiring a pickup alone (F11 "a truck for your 300 kg alone would cost about …").
    'solo_trip_rate_per_km' => 4.5,

    // Target hours from delivery to money in the farmer's bank (PRD: within 24 h).
    'payout_hours' => (int) env('PAYOUT_HOURS', 24),

    // Field officer hours shown on F12 until officers have their own schedule.
    'support_hours' => env('SUPPORT_HOURS', 'Mon–Sat, 8 AM–7 PM'),

    // Cost assumptions used when a match is generated (F3 "How we worked it out").
    'match_costs' => [
        'pooled_transport_per_kg_per_km' => 0.0057, // shared truck ≈ ₹1.20/kg over 212 km
        'flat_transport_per_kg' => 1.00,            // when the distance is unknown
        'crate_kg' => 20,
        'crate_cost' => 6.00,
        'handling_per_kg' => 0.10,
        'offer_ttl_hours' => 48,
    ],

    // Payout rail. "simulated" marks payouts paid with a SIM- reference (local and demo only);
    // a real bank/PG adapter replaces it before launch.
    'payouts_driver' => env('PAYOUTS_DRIVER', 'simulated'),

    'frontend_urls' => array_filter(explode(',', (string) env('FRONTEND_URLS', ''))),
];
