<?php

namespace Cms\Tests\Classes;

use Illuminate\Support\Facades\Session;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;
use Winter\Storm\Halcyon\Model;
use Winter\Storm\Support\Facades\Config;

/**
 * An X-XSRF-TOKEN header that cannot be decrypted is treated as a missing token, as Laravel's VerifyCsrfToken middleware does.
 */
class SecurityControllerCsrfTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    public function setUp(): void
    {
        parent::setUp();

        Config::set('cms.themesPath', '/modules/cms/tests/fixtures/themes');
        Config::set('cms.activeTheme', 'test');
        Config::set('cms.backendUri', 'backend');
        Config::set('cms.enableCsrfProtection', true);

        Model::clearBootedModels();
        Model::flushEventListeners();

        $this->withSession(['test' => true]);
    }

    public function testFrontendPostbackWithUndecryptableHeaderRendersThePage(): void
    {
        $response = $this->call('POST', '/ajax-test', ['_handler' => 'onTest'], [], [], [
            'HTTP_X_XSRF_TOKEN' => 'not-a-valid-payload',
        ]);

        $this->assertEquals(200, $response->getStatusCode());
    }

    public function testBackendRequestWithUndecryptableHeaderIsRejected(): void
    {
        $response = $this->call('POST', '/backend/backend/auth/signin', [], [], [], [
            'HTTP_X_XSRF_TOKEN' => 'not-a-valid-payload',
        ]);

        $this->assertEquals(403, $response->getStatusCode());
    }

    /**
     * A structurally valid payload that was not encrypted with the application's key.
     */
    public function testBackendRequestWithForeignPayloadIsRejected(): void
    {
        $payload = base64_encode(json_encode([
            'iv' => base64_encode(str_repeat('a', 16)),
            'value' => base64_encode('value'),
            'mac' => str_repeat('0', 64),
        ]));

        $response = $this->call('POST', '/backend/backend/auth/signin', [], [], [], [
            'HTTP_X_XSRF_TOKEN' => $payload,
        ]);

        $this->assertEquals(403, $response->getStatusCode());
    }

    public function testValidTokenIsAcceptedWithUndecryptableHeader(): void
    {
        $response = $this->call('POST', '/backend/backend/auth/signin', [], [], [], [
            'HTTP_X_CSRF_TOKEN' => Session::token(),
            'HTTP_X_XSRF_TOKEN' => 'not-a-valid-payload',
        ]);

        $this->assertNotEquals(403, $response->getStatusCode());
        $this->assertLessThan(500, $response->getStatusCode());
    }
}
