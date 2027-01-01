<?php

namespace System\Tests\Classes;

use Cache;
use stdClass;
use System\Classes\UpdateManager;
use System\Tests\Bootstrap\TestCase;

class OfflineUpdateManager extends UpdateManager
{
    public array $requests = [];

    public function requestServerData($uri, $postData = [])
    {
        $this->requests[] = $uri;

        return [['code' => 'Acme.Blog', 'name' => 'Blog', 'stars' => 5, 'price' => null, 'tags' => ['a', 'b']]];
    }

    public function forgetLoadedProducts()
    {
        $this->productCache = null;
    }
}

class UpdateManagerProductCacheTest extends TestCase
{
    protected const PRODUCT = ['code' => 'Acme.Blog', 'name' => 'Blog', 'stars' => 5, 'price' => null, 'tags' => ['a', 'b']];

    protected function encode($value): string
    {
        return base64_encode(serialize($value));
    }

    public function testProductsAreReadBackFromTheCache()
    {
        $manager = OfflineUpdateManager::instance();

        $this->assertSame([self::PRODUCT], $manager->requestPopularProducts('plugin'));
        $this->assertSame([self::PRODUCT], $manager->requestPopularProducts('plugin'));

        $manager->forgetLoadedProducts();
        $this->assertSame([self::PRODUCT], $manager->requestProductDetails(['Acme.Blog'], 'plugin'));

        $this->assertSame(['plugin/popular'], $manager->requests);
    }

    public function testUnknownProductsAreReadBackFromTheCache()
    {
        $manager = OfflineUpdateManager::instance();

        $this->assertSame([], $manager->requestProductDetails(['Acme.Unknown'], 'theme'));
        $manager->forgetLoadedProducts();
        $this->assertSame([], $manager->requestProductDetails(['Acme.Unknown'], 'theme'));

        $this->assertSame(['theme/details'], $manager->requests);
    }

    public function testUnusableEntriesAreRequestedAgain()
    {
        $manager = OfflineUpdateManager::instance();

        foreach ([$this->encode([new stdClass]), $this->encode('text'), 'garbage'] as $entry) {
            $manager->requests = [];
            $manager->forgetLoadedProducts();
            Cache::put('system-updates-popular-plugin', $entry);
            Cache::put('system-updates-product-details', $entry);

            $this->assertSame([self::PRODUCT], $manager->requestPopularProducts('plugin'));
            $this->assertSame([self::PRODUCT], $manager->requestPopularProducts('plugin'));
            $this->assertSame(['plugin/popular'], $manager->requests);
        }

        $manager->requests = [];
        $manager->forgetLoadedProducts();
        Cache::put('system-updates-product-details', $this->encode(['theme' => [], 'plugin' => ['Acme.Blog' => new stdClass]]));

        $this->assertSame([self::PRODUCT], $manager->requestProductDetails(['Acme.Blog'], 'plugin'));
        $this->assertSame(['plugin/details'], $manager->requests);
    }
}
