<?php

namespace System\Tests\Helpers;

use stdClass;
use System\Classes\MediaLibraryItem;
use System\Helpers\Cache as CacheHelper;
use System\Tests\Bootstrap\TestCase;

class CacheHelperTest extends TestCase
{
    public function testDecodesAnArrayOfPlainValues()
    {
        $value = ['string' => 'a', 'int' => 1, 'float' => 1.5, 'bool' => false, 'null' => null, 'nested' => [3 => ['x']]];

        $this->assertSame($value, CacheHelper::decodeArray(base64_encode(serialize($value))));
        $this->assertSame($value, CacheHelper::decodeArray(serialize($value), base64: false));
        $this->assertSame([], CacheHelper::decodeArray(base64_encode(serialize([]))));
    }

    public function malformedPayloads()
    {
        return [
            'missing' => [null],
            'not a string' => [['a']],
            'empty' => [''],
            'not base64' => ['***'],
            'not serialized' => [base64_encode('hello')],
            'truncated' => [base64_encode(substr(serialize(['a', 'b']), 0, -3))],
            'serialized false' => [base64_encode(serialize(false))],
            'serialized string' => [base64_encode(serialize('a'))],
            'serialized object' => [base64_encode(serialize(new stdClass))],
        ];
    }

    /**
     * @dataProvider malformedPayloads
     */
    public function testReturnsNullForMalformedPayloads($payload)
    {
        $this->assertNull(CacheHelper::decodeArray($payload));
    }

    public function testReturnsNullWhenAnObjectIsNotAllowed()
    {
        $item = new MediaLibraryItem('/a.txt', 1, 2, MediaLibraryItem::TYPE_FILE, '/a.txt');
        $encode = fn ($value) => base64_encode(serialize($value));

        $this->assertNull(CacheHelper::decodeArray($encode(['a' => ['b' => $item]])));
        $this->assertEquals([$item], CacheHelper::decodeArray($encode([$item]), [MediaLibraryItem::class]));
        $this->assertNull(CacheHelper::decodeArray($encode([$item, new stdClass]), [MediaLibraryItem::class]));

        // An object held by an allowed object
        $item->size = [new stdClass];
        $this->assertNull(CacheHelper::decodeArray($encode([$item]), [MediaLibraryItem::class]));
    }

    public function testReturnsNullForAnArrayThatContainsItself()
    {
        $value = [];
        $value['self'] = &$value;

        $this->assertNull(CacheHelper::decodeArray(base64_encode(serialize($value))));
    }

    public function testAcceptsAnObjectThatIsUsedTwice()
    {
        $item = new MediaLibraryItem('/a.txt', 1, 2, MediaLibraryItem::TYPE_FILE, '/a.txt');
        $item->size = $item;

        $this->assertCount(2, CacheHelper::decodeArray(base64_encode(serialize([$item, $item])), [MediaLibraryItem::class]));
    }
}
