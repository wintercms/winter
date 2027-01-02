<?php

namespace Backend\Tests\Widgets;

use ApplicationException;
use Backend\Classes\Controller as BackendController;
use Backend\Classes\FormField;
use Backend\FormWidgets\RichEditor;
use Backend\Widgets\MediaManager;
use Config;
use Event;
use File;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Request;
use Response;
use Storage;
use System\Classes\MediaLibrary;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;

/**
 * Files in the Media Library are referenced by path from published content, so nothing may
 * take the place of an existing one unless the user asked for that.
 */
class MediaManagerConflictTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function setUp(): void
    {
        parent::setUp();

        $this->app->useStoragePath(base_path('storage/temp'));

        Config::set('filesystems.disks.test_local', [
            'driver' => 'local',
            'root'   => storage_path('app'),
            'url'    => '/storage/temp/app',
        ]);
        Config::set('cms.storage.media', [
            'disk'   => 'test_local',
            'folder' => 'media',
            'path'   => '/storage/temp/app/media',
        ]);

        File::makeDirectory(storage_path('app/media/docs'), 0777, true, true);
    }

    public function tearDown(): void
    {
        // Not storage_path(), which is the real media library when setUp() fails early
        File::deleteDirectory(base_path('storage/temp/app/media'));

        parent::tearDown();
    }

    public function testUploadKeepsTheExistingFile()
    {
        $this->store(['docs/report.txt' => 'original']);

        $this->assertEquals('/storage/temp/app/media/docs/report_1.txt', $this->upload('report.txt', 'second'));
        $this->assertEquals('/storage/temp/app/media/docs/report_2.txt', $this->upload('report.TXT', 'third'));

        $this->assertLibrary([
            'docs/report.txt' => 'original',
            'docs/report_1.txt' => 'second',
            'docs/report_2.txt' => 'third',
        ]);
    }

    public function testUploadKeepsAFileWhoseNameIsCleanedToTheSameOne()
    {
        $this->upload('plan (1).txt', 'first');
        $this->upload('plan [1].txt', 'second');

        $this->assertLibrary(['docs/plan-1.txt' => 'first', 'docs/plan-1_1.txt' => 'second']);
    }

    public function testUploadReplacesTheExistingFileOnRequest()
    {
        $this->store(['docs/report.txt' => 'original']);

        $link = $this->upload('report.txt', 'second', ['replace_existing' => '1']);

        $this->assertEquals('/storage/temp/app/media/docs/report.txt', $link);
        $this->assertLibrary(['docs/report.txt' => 'second']);
    }

    /**
     * Plugins can store the file themselves, as Winter.DriverAWS does for uploads streamed to S3
     */
    public function testUploadStoredByAPluginKeepsTheExistingFile()
    {
        $this->store(['docs/report.txt' => 'original']);

        Event::listen('backend.widgets.uploadable.onUpload', function ($widget) {
            $path = $widget->uploadableGetUploadPath('report.txt');
            $widget->uploadableGetDisk()->put($path, 'streamed');

            return Response::make(['link' => $widget->uploadableGetUploadUrl($path)]);
        });

        $this->assertEquals('/storage/temp/app/media/docs/report_1.txt', $this->upload('report.txt', ''));
        $this->assertLibrary(['docs/report.txt' => 'original', 'docs/report_1.txt' => 'streamed']);

        $this->upload('report.txt', '', ['replace_existing' => '1']);
        $this->assertLibrary(['docs/report.txt' => 'streamed', 'docs/report_1.txt' => 'streamed']);
    }

    public function testUploadFailsWhenTheFileCannotBeStored()
    {
        // The number that makes the name free also makes it longer than a file name can be
        $name = str_repeat('a', 251) . '.txt';
        $this->store(['docs/' . $name => 'original']);

        try {
            $this->upload($name, 'second');
            $this->fail('The upload was reported as successful');
        } catch (ApplicationException $ex) {
            $this->assertStringContainsString('could not be stored', $ex->getMessage());
        }

        $this->assertLibrary(['docs/' . $name => 'original']);
    }

    public function testRichEditorUploadKeepsTheExistingFile()
    {
        $this->store(['uploaded-files/photo.txt' => 'original']);

        $editor = new RichEditor(new BackendController(), new FormField('content', 'Content'));

        $this->assertEquals(
            '/storage/temp/app/media/uploaded-files/photo_1.txt',
            $this->upload('photo.txt', 'second', [], $editor)
        );
        $this->assertLibrary([
            'uploaded-files/photo.txt' => 'original',
            'uploaded-files/photo_1.txt' => 'second',
        ]);
    }

    public function testConflictCheckReportsTheNamesThatAreTaken()
    {
        $this->store(['docs/report.txt' => '', 'docs/plan-1.txt' => '', 'elsewhere.txt' => '']);

        Request::merge([
            'path' => '/docs',
            'names' => ['new.txt', 'report.TXT', 'elsewhere.txt', 'blocked.php', 'plan (1).txt', ['report.txt']],
        ]);

        $this->assertEquals(
            [1 => 'report.txt', 4 => 'plan-1.txt'],
            (array) $this->manager()->onCheckUploadConflicts()['conflicts']
        );
    }

    /**
     * @dataProvider takenNameProvider
     */
    public function testRenameRefusesATakenName(string $type, string $from, string $name)
    {
        $files = ['docs/a.txt' => 'a', 'docs/b.txt' => 'b', 'docs/one/x.txt' => 'one', 'docs/two/x.txt' => 'two'];
        $this->store($files);

        try {
            $this->rename($type, $from, $name);
            $this->fail('The rename was not refused');
        } catch (ApplicationException $ex) {
            $this->assertStringContainsString("($name)", $ex->getMessage());
        }

        $this->assertLibrary($files);
    }

    public static function takenNameProvider(): array
    {
        return [
            'file to a file' => ['file', '/docs/b.txt', 'a.txt'],
            'folder to a folder' => ['folder', '/docs/two', 'one'],
            'folder to a file' => ['folder', '/docs/two', 'a.txt'],
        ];
    }

    /**
     * The new name finds the item itself where paths are not case-sensitive, such as on Windows
     */
    public function testRenameCanChangeOnlyTheLetterCase()
    {
        $this->store(['docs/a.txt' => 'a', 'docs/one/x.txt' => 'one']);

        $this->rename('file', '/docs/a.txt', 'A.txt');
        $this->rename('folder', '/docs/one', 'One');

        $this->assertLibrary(['docs/A.txt' => 'a', 'docs/One/x.txt' => 'one']);
    }

    public function testMoveRefusesTheWholeSelectionWhenANameIsTaken()
    {
        $files = [
            'docs/a.txt' => 'a',
            'docs/b.txt' => 'b',
            'docs/one/x.txt' => 'one',
            'target/b.txt' => 'other b',
            'target/one/x.txt' => 'other one',
        ];
        $this->store($files);

        try {
            $this->move(['/docs/a.txt', '/docs/b.txt'], ['/docs/one'], '/target');
            $this->fail('The move was not refused');
        } catch (ApplicationException $ex) {
            $this->assertStringContainsString('(b.txt, one)', $ex->getMessage());
        }

        $this->assertLibrary($files);
    }

    /**
     * Search results can hold files with the same name from different folders
     */
    public function testMoveRefusesItemsThatWouldReplaceEachOther()
    {
        $files = ['docs/a.txt' => 'first', 'docs/one/a.txt' => 'second', 'target/b.txt' => 'b'];
        $this->store($files);

        try {
            $this->move(['/docs/a.txt', '/docs/one/a.txt'], [], '/target');
            $this->fail('The move was not refused');
        } catch (ApplicationException $ex) {
            $this->assertStringContainsString('(a.txt)', $ex->getMessage());
        }

        $this->assertLibrary($files);
    }

    /**
     * Whether "a.txt" and "A.txt" are the same file depends on the disk
     *
     * @dataProvider letterCaseProvider
     */
    public function testNamesThatDifferInLetterCaseFollowTheDisk(bool $caseSensitive)
    {
        $files = ['docs/a.txt' => 'first', 'docs/one/A.txt' => 'second', 'target/b.txt' => 'b'];
        $this->store($files);
        $this->useDisk($caseSensitive);

        Request::merge(['path' => '/docs', 'names' => ['a.txt', 'A.txt']]);
        $this->assertEquals(
            $caseSensitive ? [0 => 'a.txt'] : [0 => 'a.txt', 1 => 'a.txt'],
            (array) $this->manager()->onCheckUploadConflicts()['conflicts']
        );

        // The files themselves are still stored by the platform the test runs on
        $platformIsCaseSensitive = !File::exists(storage_path('app/media/DOCS'));

        try {
            $this->move(['/docs/a.txt', '/docs/one/A.txt'], [], '/target');
            $this->assertTrue($caseSensitive, 'The move was not refused');
        } catch (ApplicationException $ex) {
            $this->assertFalse($caseSensitive, $ex->getMessage());
        }

        if (!$caseSensitive) {
            $this->assertLibrary($files);
        } elseif ($platformIsCaseSensitive) {
            $this->assertLibrary(['target/a.txt' => 'first', 'target/A.txt' => 'second', 'target/b.txt' => 'b']);
        }
    }

    public static function letterCaseProvider(): array
    {
        return ['case-sensitive disk' => [true], 'case-insensitive disk' => [false]];
    }

    public function testMoveToAFolderWithoutConflicts()
    {
        $this->store(['docs/a.txt' => 'a', 'docs/one/x.txt' => 'one', 'b.txt' => 'b']);

        $this->move(['/docs/a.txt'], ['/docs/one'], '/');

        $this->assertLibrary(['a.txt' => 'a', 'one/x.txt' => 'one', 'b.txt' => 'b']);
    }

    protected function rename(string $type, string $path, string $name): void
    {
        Request::merge(['type' => $type, 'originalPath' => $path, 'name' => $name]);

        $this->manager()->onApplyName();
    }

    protected function move(array $files, array $folders, string $dest): void
    {
        Request::merge(compact('files', 'folders', 'dest') + ['originalPath' => '/docs']);

        $this->manager()->onMoveItems();
    }

    protected function manager(): MediaManager
    {
        return new MediaManager(new BackendController(), 'manager');
    }

    /**
     * Uploads a file to the "docs" folder, unless the widget has its own, and returns its URL
     */
    protected function upload(string $name, string $contents, array $data = [], $widget = null): string
    {
        $source = storage_path('app/media-upload');
        File::put($source, $contents);

        try {
            request()->setMethod('POST');
            request()->files->set('file_data', new UploadedFile($source, $name, null, null, true));
            // The request caches the files it has converted
            (fn () => $this->convertedFiles = null)->call(request());
            Request::merge(['path' => '/docs'] + $data);

            $response = ($widget ?? $this->manager())->onUpload();
        } finally {
            File::delete($source);
        }

        return $response->getOriginalContent()['link'];
    }

    /**
     * Makes the library find files the way a disk with the given case rules does, on any platform
     */
    protected function useDisk(bool $caseSensitive): void
    {
        $disk = Storage::disk('test_local');

        Storage::set('test_local', new class($disk, $caseSensitive) extends FilesystemAdapter {
            public function __construct(FilesystemAdapter $disk, protected bool $caseSensitive)
            {
                parent::__construct($disk->getDriver(), $disk->getAdapter(), $disk->getConfig());
            }

            public function exists($path)
            {
                $fold = fn ($path) => $this->caseSensitive ? $path : strtolower($path);
                $paths = array_merge($this->allFiles(), $this->allDirectories());

                return in_array($fold(ltrim($path, '/')), array_map($fold, $paths), true);
            }
        });

        MediaLibrary::forgetInstance();
    }

    protected function store(array $files): void
    {
        foreach ($files as $path => $contents) {
            $path = storage_path('app/media/' . $path);
            File::ensureDirectoryExists(dirname($path));
            File::put($path, $contents);
        }
    }

    /**
     * @param array $expected The contents of every file in the library, by path
     */
    protected function assertLibrary(array $expected): void
    {
        $actual = [];

        foreach (File::allFiles(storage_path('app/media')) as $file) {
            $actual[str_replace('\\', '/', $file->getRelativePathname())] = $file->getContents();
        }

        ksort($expected);
        ksort($actual);

        $this->assertSame($expected, $actual);
    }
}
