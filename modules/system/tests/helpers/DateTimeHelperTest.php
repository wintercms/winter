<?php

namespace System\Tests\Helpers;

use System\Helpers\DateTime as DateTimeHelper;
use System\Tests\Bootstrap\TestCase;
use System\Tests\Concerns\AssertsNoDeprecations;

class DateTimeHelperTest extends TestCase
{
    use AssertsNoDeprecations;

    public function testMomentFormat()
    {
        $this->assertSame('YYYY-MM-DD HH:mm', DateTimeHelper::momentFormat('Y-m-d H:i'));
        $this->assertSame('[d]D', DateTimeHelper::momentFormat('\dj'));
    }

    public function testMomentFormatWeekday()
    {
        $this->assertSame('d', DateTimeHelper::momentFormat('w'));
        $this->assertSame('[w]', DateTimeHelper::momentFormat('\w'));
        $this->assertSame('d[]ddd', DateTimeHelper::momentFormat('wD'));
        $this->assertSame('d[]dddd', DateTimeHelper::momentFormat('wl'));
        $this->assertSame('dddd[]d', DateTimeHelper::momentFormat('lw'));
        $this->assertSame('ddd[]d', DateTimeHelper::momentFormat('Dw'));
        $this->assertSame('d[]d', DateTimeHelper::momentFormat('ww'));
        $this->assertSame('[w]ddd', DateTimeHelper::momentFormat('\wD'));
    }

    public function testMomentFormatWithoutFormat()
    {
        // Date pickers without a configured format pass null through.
        $this->assertSame('', $this->assertNoDeprecations(fn () => DateTimeHelper::momentFormat(null)));
    }
}
