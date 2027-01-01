<?php namespace System\Helpers;

use App;
use File;
use Cache as CacheFacade;
use Config;
use Throwable;
use __PHP_Incomplete_Class;

class Cache
{
    use \Winter\Storm\Support\Traits\Singleton;

    /**
     * Execute the console command.
     */
    public static function clear()
    {
        CacheFacade::flush();
        self::clearInternal();
    }

    public static function clearInternal()
    {
        $instance = self::instance();
        $instance->clearCombiner();
        $instance->clearCache();

        if (!Config::get('cms.twigNoCache')) {
            $instance->clearTwig();
        }

        $instance->clearMeta();
    }

    /**
     * Decodes a serialized array that was read from the cache, creating no objects other than those of the allowed classes.
     *
     * Returns null, which callers should treat as a cache miss, when the value is missing, malformed, not an array, or contains an object of any other class.
     *
     * @param mixed $payload The value as returned by the cache store.
     * @param array $allowedClasses Names of the classes the array may contain. Subclasses must be listed separately.
     * @param bool $base64 Whether the serialized array was Base64 encoded before it was stored.
     */
    public static function decodeArray(mixed $payload, array $allowedClasses = [], bool $base64 = true): ?array
    {
        if (is_string($payload) && $base64) {
            $payload = base64_decode($payload, true);
        }

        if (!is_string($payload)) {
            return null;
        }

        try {
            $value = @unserialize($payload, ['allowed_classes' => $allowedClasses ?: false]);

            return is_array($value) && !self::containsIncompleteObject($value) ? $value : null;
        } catch (Throwable $ex) {
            return null;
        }
    }

    /**
     * Checks whether an unserialized array contains an object whose class was not allowed.
     */
    private static function containsIncompleteObject(array $values, array &$checked = []): bool
    {
        $found = false;

        array_walk_recursive($values, function ($value) use (&$found, &$checked) {
            if ($found || !is_object($value) || isset($checked[spl_object_id($value)])) {
                return;
            }

            $checked[spl_object_id($value)] = true;
            $found = $value instanceof __PHP_Incomplete_Class
                || self::containsIncompleteObject((array) $value, $checked);
        });

        return $found;
    }

    /*
     * Combiner
     */
    public function clearCombiner()
    {
        $path = storage_path().'/cms/combiner';
        if (!is_dir($path)) {
            return;
        }
        foreach (File::directories($path) as $directory) {
            File::deleteDirectory($directory);
        }
    }

    /*
     * Cache
     */
    public function clearCache()
    {
        $path = storage_path().'/cms/cache';
        if (!is_dir($path)) {
            return;
        }
        foreach (File::directories(storage_path().'/cms/cache') as $directory) {
            File::deleteDirectory($directory);
        }
    }

    /*
     * Twig
     */
    public function clearTwig()
    {
        $path = storage_path().'/cms/twig';
        if (!is_dir($path)) {
            return;
        }
        foreach (File::directories(storage_path().'/cms/twig') as $directory) {
            File::deleteDirectory($directory);
        }
    }

    /*
     * Meta
     */
    public function clearMeta()
    {
        File::delete(App::getCachedCompilePath());
        File::delete(App::getCachedServicesPath());
    }
}
