<?php

declare(strict_types=1);

arch()->preset()->php();
arch()->preset()->security();
arch()->expect('He4rt\Id')->toUseStrictTypes();
