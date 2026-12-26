<?php

declare(strict_types=1);

return [
    'he4rt' => [
        'client_id' => env('HE4RT_ID_CLIENT_ID'),
        'client_secret' => env('HE4RT_ID_CLIENT_SECRET'),
        'redirect' => env('HE4RT_ID_REDIRECT_URI', '/auth/he4rt/callback'),
        'issuer' => env('HE4RT_ID_ISSUER', 'https://id.heartdevs.com'),
    ],
];
