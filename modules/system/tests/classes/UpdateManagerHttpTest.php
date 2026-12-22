<?php

namespace System\Tests\Classes;

use ReflectionMethod;
use System\Classes\UpdateManager;
use System\Tests\Bootstrap\TestCase;
use Winter\Storm\Network\Http;

class UpdateManagerHttpTest extends TestCase
{
    public function testGatewayRequestsVerifyTheCertificate()
    {
        $http = new Http;

        $method = new ReflectionMethod(UpdateManager::class, 'applyHttpAttributes');
        $method->setAccessible(true);
        $method->invoke(UpdateManager::instance(), $http, []);

        $this->assertSame(true, $http->requestOptions[CURLOPT_SSL_VERIFYPEER] ?? null);
        $this->assertSame(2, $http->requestOptions[CURLOPT_SSL_VERIFYHOST] ?? null);
    }
}
