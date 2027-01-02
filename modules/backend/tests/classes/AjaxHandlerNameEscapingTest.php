<?php

namespace Backend\Tests\Classes;

use Backend\Classes\Controller as BackendController;
use Cms\Classes\Controller as CmsController;
use Illuminate\Http\Request as HttpRequest;
use Illuminate\Support\Facades\Request;
use ReflectionMethod;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;
use Winter\Storm\Exception\SystemException;

/**
 * The messages that report an invalid AJAX handler or partial name include the name as it was requested, so the name must be HTML-encoded.
 */
class AjaxHandlerNameEscapingTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    protected const MARKUP_NAMES = [
        '<b>name</b>',
        '<a href="/page">name</a>',
        '"><i title=\'name\'>',
        '<b unclosed',
    ];

    public function testBackendHandlerNameIsEncoded(): void
    {
        $this->assertHandlerNamesEncoded(new BackendController);
    }

    public function testCmsHandlerNameIsEncoded(): void
    {
        $this->assertHandlerNamesEncoded(new CmsController);
    }

    public function testBackendPartialNameIsEncoded(): void
    {
        $this->assertPartialNamesEncoded(new BackendController);
    }

    public function testCmsPartialNameIsEncoded(): void
    {
        $this->assertPartialNamesEncoded(new CmsController);
    }

    public function testNamesWithoutMarkupAreReportedUnchanged(): void
    {
        foreach ([new BackendController, new CmsController] as $controller) {
            foreach (['not_a_handler', 'onfoo', 'myPlugin::save', 'ünïcødé_handler'] as $name) {
                $this->assertStringContainsString($name, $this->handlerMessage($controller, $name));
            }
        }
    }

    public function testValidHandlerNamesAreAccepted(): void
    {
        foreach ([new BackendController, new CmsController] as $controller) {
            foreach (['onSave', 'onDelete', 'myWidget::onSave'] as $name) {
                $this->assertNull($this->handlerMessage($controller, $name));
            }
        }
    }

    protected function assertHandlerNamesEncoded(object $controller): void
    {
        foreach (self::MARKUP_NAMES as $name) {
            $this->assertNameEncoded($name, $this->handlerMessage($controller, $name));
        }
    }

    protected function assertPartialNamesEncoded(object $controller): void
    {
        foreach (self::MARKUP_NAMES as $name) {
            $this->assertNameEncoded($name, $this->partialMessage($controller, $name));
        }
    }

    /**
     * Quotes are not compared, as SystemException decodes them again when it cleans its message.
     */
    protected function assertNameEncoded(string $name, ?string $message): void
    {
        $this->assertStringContainsString(
            htmlspecialchars($name, ENT_NOQUOTES),
            str_replace(['&quot;', '&#039;'], ['"', "'"], (string) $message)
        );
    }

    /**
     * Returns the message that rejects the handler name, or null if the name is valid.
     */
    protected function handlerMessage(object $controller, string $name): ?string
    {
        return $this->messageFrom($controller, 'validateHandlerName', [$name]);
    }

    /**
     * Returns the message that rejects the partial name in an AJAX request with a valid handler name.
     */
    protected function partialMessage(object $controller, string $name): ?string
    {
        $request = HttpRequest::create('/ajax-test', 'POST');
        $request->headers->set('X-Requested-With', 'XMLHttpRequest');
        $request->headers->set('X-WINTER-REQUEST-HANDLER', 'onTest');
        $request->headers->set('X-WINTER-REQUEST-PARTIALS', $name);
        Request::swap($request);

        return $this->messageFrom($controller, 'execAjaxHandlers');
    }

    protected function messageFrom(object $controller, string $method, array $args = []): ?string
    {
        $method = new ReflectionMethod($controller, $method);
        $method->setAccessible(true);

        try {
            $method->invokeArgs($controller, $args);
        } catch (SystemException $ex) {
            return $ex->getMessage();
        }

        return null;
    }
}
