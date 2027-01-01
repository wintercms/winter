<?php

namespace Cms\Tests\Classes;

use Cache;
use Cms\Classes\Theme;
use Cms\Traits\UrlMaker;
use Config;
use stdClass;
use System\Tests\Bootstrap\TestCase;

class UrlMakerModel
{
    use UrlMaker;

    protected $urlComponentName = 'testArchive';

    public function cacheKey()
    {
        return 'urlMaker' . $this->urlComponentName . crc32(get_class($this));
    }

    public function forgetPageName()
    {
        static::$urlPageName = null;
    }
}

class UrlMakerTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        Config::set('cms.activeTheme', 'test');
        Theme::resetCache();
    }

    public function testPageNameIsReadBackFromTheCache()
    {
        $model = new UrlMakerModel;
        $model->forgetPageName();
        $pageName = $model->getUrlPageName();
        $entry = Cache::get($model->cacheKey());

        $this->assertNotEmpty($pageName);
        $this->assertSame($pageName, unserialize($entry, ['allowed_classes' => false])['fileName']);

        // A different name shows that the second call uses the cached entry
        $cached = unserialize($entry, ['allowed_classes' => false]);
        $cached['fileName'] = 'from-cache';
        Cache::put($model->cacheKey(), serialize($cached));
        $model->forgetPageName();

        $this->assertSame('from-cache', $model->getUrlPageName());
    }

    public function testUnusableEntriesAreRebuilt()
    {
        $model = new UrlMakerModel;
        $model->forgetPageName();
        $pageName = $model->getUrlPageName();
        $entry = Cache::get($model->cacheKey());

        $withObject = unserialize($entry, ['allowed_classes' => false]);
        $withObject['fileName'] = new stdClass;

        foreach ([serialize($withObject), serialize('text'), 'garbage'] as $unusable) {
            Cache::put($model->cacheKey(), $unusable);
            $model->forgetPageName();

            $this->assertSame($pageName, $model->getUrlPageName());
            $this->assertSame($entry, Cache::get($model->cacheKey()));
        }
    }
}
