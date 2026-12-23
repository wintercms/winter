<?php

namespace Cms\Tests\Widgets;

use Backend\Tests\Fixtures\Models\UserFixture;
use Cms\Classes\Theme;
use Cms\Controllers\Index;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Request;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

class AssetListMoveFormTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function tearDown(): void
    {
        Theme::resetCache();

        parent::tearDown();
    }

    /**
     * The destination list indents directories with `&nbsp;` entities, which must reach the browser as they are.
     */
    public function testDestinationDirectoriesKeepTheirIndent(): void
    {
        $this->app->setThemesPath(base_path('modules/cms/tests/fixtures/themes'));
        Config::set('cms.editTheme', 'test');
        Theme::resetCache();

        $this->actingAs((new UserFixture)->withPermission('cms.manage_assets', true));

        $assetList = (new Index)->widget->assetList;

        Request::merge(['theme' => 'test', 'file' => ['css/style1.css' => 1]]);

        $html = (string) $assetList->onLoadMovePopup();

        $this->assertStringContainsString('>' . str_repeat('&nbsp;', 4) . 'js</option>', $html);
        $this->assertStringContainsString('>' . str_repeat('&nbsp;', 8) . 'subdir</option>', $html);
    }
}
