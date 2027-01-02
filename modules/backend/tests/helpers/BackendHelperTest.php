<?php

namespace Backend\Tests\Helpers;

use System\Tests\Bootstrap\TestCase;
use Backend\Helpers\Backend;
use Backend\Helpers\Exception\DecompileException;
use Winter\Storm\Support\Facades\File;

class BackendHelperTest extends TestCase
{
    public function testDecompileAssets()
    {
        $backendHelper = new Backend;
        $assets = $backendHelper->decompileAsset('modules/backend/tests/fixtures/assets/compilation.js');

        $this->assertCount(2, $assets);
        $this->assertStringContainsString('file1.js', $assets[0]);
        $this->assertStringContainsString('file2.js', $assets[1]);
    }

    public function testDecompileAssetsWithoutTrailingNewline()
    {
        $directory = 'storage/framework/cache/' . uniqid('decompile_');
        File::makeDirectory(base_path($directory . '/js'), 0777, true);
        File::put(base_path($directory . '/js/file1.js'), "console.log('Test File 1');\n");
        File::put(base_path($directory . '/js/file2.js'), "console.log('Test File 2');\n");
        File::put(base_path($directory . '/compilation.js'), "=require js/file1.js\n=require js/file2.js");

        try {
            $backendHelper = new Backend;
            $assets = $backendHelper->decompileAsset($directory . '/compilation.js');
        } finally {
            File::deleteDirectory(base_path($directory));
        }

        $this->assertCount(2, $assets);
        $this->assertStringContainsString('file1.js', $assets[0]);
        $this->assertStringContainsString('file2.js', $assets[1]);
    }

    public function testDecompileMissingFile()
    {
        $this->expectException(DecompileException::class);

        $backendHelper = new Backend;
        $assets = $backendHelper->decompileAsset('modules/backend/tests/fixtures/assets/missing.js');
    }
}
