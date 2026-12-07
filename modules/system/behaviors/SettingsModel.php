<?php namespace System\Behaviors;

use Exception;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Log;
use System\Classes\ModelBehavior;
use Winter\Storm\Database\Model;

/**
 * Settings model extension
 *
 * Add this the model class definition:
 *
 *     public $implement = ['System.Behaviors.SettingsModel'];
 *     public $settingsCode = 'author_plugin_code';
 *     public $settingsFields = 'fields.yaml';
 *
 * Optionally:
 *
 *     public $settingsCacheTtl = 1440;
 *
 * Settings that should be encrypted at rest (i.e. API keys or passwords) can be listed with:
 *
 *     public $settingsEncrypted = ['api_key'];
 *
 * These values are encrypted with the application key when the record is saved and decrypted
 * when it is loaded, so they are always readable as plain values through the model. Values
 * stored before a setting was marked as encrypted are read as-is and are encrypted the next
 * time the settings are saved. Values that cannot be decrypted, e.g. after the application
 * key was changed, are logged and read as null, and stay stored as they are until a new,
 * non-empty value is set.
 *
 */
class SettingsModel extends ModelBehavior
{
    use \System\Traits\ConfigMaker;

    protected $recordCode;
    protected $fieldConfig;
    protected $fieldValues = [];

    /**
     * @var array Stored values of encrypted settings that could not be decrypted, keyed by setting name.
     */
    protected $undecryptableValues = [];

    /**
     * @var integer Settings cache TTL, in seconds.
     */
    protected int $cacheTtl = 1440;

    /**
     * @var array Internal cache of model objects.
     */
    private static $instances = [];

    /**
     * @inheritDoc
     */
    protected $requiredProperties = ['settingsFields', 'settingsCode'];

    /**
     * Constructor
     */
    public function __construct($model)
    {
        parent::__construct($model);

        $this->model->setTable('system_settings');
        $this->model->jsonable(['value']);
        $this->model->guard([]);
        $this->model->timestamps = false;

        $this->configPath = $this->guessConfigPathFrom($model);

        /*
         * Access to model's overrides is unavailable, using events instead
         */
        $this->model->bindEvent('model.afterFetch', [$this, 'afterModelFetch']);
        $this->model->bindEvent('model.beforeSave', [$this, 'beforeModelSave']);
        $this->model->bindEvent('model.afterSave', [$this, 'afterModelSave']);
        $this->model->bindEvent('model.setAttribute', [$this, 'setSettingsValue']);
        $this->model->bindEvent('model.saveInternal', [$this, 'saveModelInternal']);

        /*
         * Parse the config
         */
        $this->recordCode = $this->model->settingsCode;

        if ($this->model->propertyExists('settingsCacheTtl')) {
            $this->cacheTtl = (int) $this->model->settingsCacheTtl;
        }
    }

    /**
     * Create an instance of the settings model, intended as a static method
     */
    public function instance()
    {
        if (isset(self::$instances[$this->recordCode])) {
            return self::$instances[$this->recordCode];
        }

        if (!$item = $this->getSettingsRecord()) {
            $this->model->initSettingsData();
            $item = $this->model;
        }

        return self::$instances[$this->recordCode] = $item;
    }

    /**
     * Reset the settings to their defaults, this will delete the record model
     */
    public function resetDefault()
    {
        if ($record = $this->getSettingsRecord()) {
            $record->delete();
            unset(self::$instances[$this->recordCode]);
            Cache::forget($this->getCacheKey());
        }
    }

    /**
     * Checks if the model has been set up previously, intended as a static method
     */
    public function isConfigured(): bool
    {
        if (!App::hasDatabase()) {
            return false;
        }

        $record = null;
        try {
            $record = $this->getSettingsRecord();
        } catch (QueryException $ex) {
            // SQLSTATE[42S02]: Base table or view not found - migrations haven't run yet
            if ($ex->getCode() !== '42S02') {
                Log::error($ex, ['skipDatabaseLog' => true]);
            }
        }

        return $record !== null;
    }

    /**
     * Returns the raw Model record that stores the settings.
     */
    public function getSettingsRecord(): ?Model
    {
        $query = $this->model->where('item', $this->recordCode);

        if ($this->cacheTtl > 0) {
            $query = $query->remember($this->cacheTtl, $this->getCacheKey());
        }

        $record = $query->first();

        return $record ?: null;
    }

    /**
     * Set a single or array key pair of values, intended as a static method
     */
    public function set($key, $value = null)
    {
        $data = is_array($key) ? $key : [$key => $value];
        $obj = self::instance();
        $obj->fill($data);
        return $obj->save();
    }

    /**
     * Helper for getSettingsValue, intended as a static method
     */
    public function get($key, $default = null)
    {
        return $this->instance()->getSettingsValue($key, $default);
    }

    /**
     * Get a single setting value, or return a default value
     */
    public function getSettingsValue($key, $default = null)
    {
        if (array_key_exists($key, $this->fieldValues)) {
            return $this->fieldValues[$key];
        }

        return array_get($this->fieldValues, $key, $default);
    }

    /**
     * Set a single setting value, if allowed.
     */
    public function setSettingsValue($key, $value)
    {
        if ($this->isKeyAllowed($key)) {
            return;
        }

        $this->fieldValues[$key] = $value;

        // A new value replaces a stored value that could not be decrypted. An empty value does
        // not, as that is how the unreadable value is shown (e.g. an empty password field in
        // the backend form), so saving it back unchanged must keep the stored value.
        if ($value !== null && $value !== '') {
            unset($this->undecryptableValues[$key]);
        }
    }

    /**
     * Default values to set for this model, override
     */
    public function initSettingsData()
    {
    }

    /**
     * Populate the field values from the database record.
     */
    public function afterModelFetch()
    {
        $this->fieldValues = $this->decryptSettingsValues($this->model->value ?: []);
        $this->model->attributes = array_merge($this->fieldValues, $this->model->attributes);
    }

    /**
     * Internal save method for the model
     * @return void
     */
    public function saveModelInternal()
    {
        // Purge the field values from the attributes
        $this->model->attributes = array_diff_key($this->model->attributes, $this->fieldValues);
    }

    /**
     * Before the model is saved, ensure the record code is set
     * and the jsonable field values
     */
    public function beforeModelSave()
    {
        $this->model->item = $this->recordCode;
        if ($this->fieldValues) {
            $this->model->value = $this->encryptSettingsValues($this->fieldValues);
        }
    }

    /**
     * Returns the names of the settings that are encrypted at rest.
     */
    protected function getEncryptedKeys(): array
    {
        if (!$this->model->propertyExists('settingsEncrypted')) {
            return [];
        }

        return (array) $this->model->settingsEncrypted;
    }

    /**
     * Encrypts the values of the settings that are flagged as encrypted. Empty values are
     * left as they are, there is nothing to protect in them. Values that could not be
     * decrypted are written back as they were stored, encrypting them again would make
     * them unrecoverable.
     */
    protected function encryptSettingsValues(array $values): array
    {
        foreach ($this->getEncryptedKeys() as $key) {
            if (array_key_exists($key, $this->undecryptableValues)) {
                $values[$key] = $this->undecryptableValues[$key];
                continue;
            }

            $value = $values[$key] ?? null;

            if ($value !== null && $value !== '') {
                $values[$key] = Crypt::encrypt($value);
            }
        }

        return $values;
    }

    /**
     * Decrypts the values of the settings that are flagged as encrypted. Values that are not
     * encrypted payloads were stored before the setting was encrypted and are returned
     * unchanged. Payloads that cannot be decrypted are logged and returned as null, their
     * stored value is kept aside so that saving the settings does not lose it.
     */
    protected function decryptSettingsValues(array $values): array
    {
        $this->undecryptableValues = [];

        foreach ($this->getEncryptedKeys() as $key) {
            if (!isset($values[$key]) || !is_string($values[$key]) || !$this->isEncryptedPayload($values[$key])) {
                continue;
            }

            try {
                $values[$key] = Crypt::decrypt($values[$key]);
            } catch (DecryptException $e) {
                Log::warning(sprintf(
                    'Unable to decrypt the "%s" setting of "%s": %s',
                    $key,
                    $this->recordCode,
                    $e->getMessage()
                ));

                $this->undecryptableValues[$key] = $values[$key];
                $values[$key] = null;
            }
        }

        return $values;
    }

    /**
     * Checks if the value has the shape of a payload created by the application encrypter.
     */
    protected function isEncryptedPayload(string $value): bool
    {
        $payload = json_decode((string) base64_decode($value, true), true);

        return is_array($payload) && isset($payload['iv'], $payload['value'], $payload['mac']);
    }

    /**
     * After the model is saved, clear the cached query entry
     * and restart queue workers so they have the latest settings
     * @return void
     */
    public function afterModelSave()
    {
        Cache::forget($this->getCacheKey());

        try {
            Artisan::call('queue:restart');
        } catch (Exception $e) {
            Log::warning($e->getMessage());
        }
    }

    /**
     * Checks if a key is legitimate or should be added to
     * the field value collection
     */
    protected function isKeyAllowed($key)
    {
        /*
         * Let the core columns through
         */
        if ($key == 'id' || $key == 'value' || $key == 'item') {
            return true;
        }

        /*
         * Let relations through
         */
        if ($this->model->hasRelation($key)) {
            return true;
        }

        return false;
    }

    /**
     * Returns the field configuration used by this model.
     */
    public function getFieldConfig()
    {
        if ($this->fieldConfig !== null) {
            return $this->fieldConfig;
        }

        return $this->fieldConfig = $this->makeConfig($this->model->settingsFields);
    }

    /**
     * Returns a cache key for this record.
     */
    protected function getCacheKey()
    {
        return 'system::settings.'.$this->recordCode;
    }

    /**
     * Clears the internal memory cache of model instances.
     * @return void
     */
    public static function clearInternalCache()
    {
        static::$instances = [];
    }
}
