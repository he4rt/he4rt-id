<?php

declare(strict_types=1);

use Tests\TestCase;

pest()->extend(TestCase::class)->beforeEach(function (): void {
    $this->withoutExceptionHandling();
});
