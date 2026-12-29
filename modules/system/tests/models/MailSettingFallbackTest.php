<?php

namespace System\Tests\Models;

use Config;
use System\Models\MailSetting;
use System\Tests\Bootstrap\PluginTestCase;

/**
 * Blank backend mail fields must not replace the file and environment configuration.
 */
class MailSettingFallbackTest extends PluginTestCase
{
    use \System\Tests\Concerns\MigratesDatabaseOnce;

    public function setUp(): void
    {
        parent::setUp();

        MailSetting::clearInternalCache();

        Config::set('mail.mailers.smtp.host', 'env.example.com');
        Config::set('mail.mailers.smtp.port', 2525);
        Config::set('mail.mailers.smtp.encryption', 'tls');
        Config::set('mail.mailers.smtp.username', 'env-user');
        Config::set('mail.mailers.smtp.password', 'env-password');
    }

    public function tearDown(): void
    {
        try {
            MailSetting::clearInternalCache();
        } finally {
            parent::tearDown();
        }
    }

    public function testBlankFieldsKeepTheConfiguredValues(): void
    {
        $this->save([
            'smtp_address' => '',
            'smtp_port' => null,
            'smtp_authorization' => '1',
            'smtp_user' => '',
            'smtp_password' => '',
        ]);

        MailSetting::applyConfigValues();

        $this->assertSame('env.example.com', Config::get('mail.mailers.smtp.host'));
        $this->assertSame(2525, Config::get('mail.mailers.smtp.port'));
        $this->assertSame('tls', Config::get('mail.mailers.smtp.encryption'));
        $this->assertSame('env-user', Config::get('mail.mailers.smtp.username'));
        $this->assertSame('env-password', Config::get('mail.mailers.smtp.password'));
    }

    public function testFilledFieldsOverrideTheConfiguredValues(): void
    {
        $this->save([
            'smtp_address' => 'db.example.com',
            'smtp_port' => 587,
            'smtp_authorization' => '0',
        ]);

        MailSetting::applyConfigValues();

        $this->assertSame('db.example.com', Config::get('mail.mailers.smtp.host'));
        $this->assertEquals(587, Config::get('mail.mailers.smtp.port'));
        $this->assertNull(Config::get('mail.mailers.smtp.encryption'));
        $this->assertNull(Config::get('mail.mailers.smtp.username'));
        $this->assertNull(Config::get('mail.mailers.smtp.password'));
    }

    public function testABlankSendModeAppliesTheSettingsOfTheConfiguredMode(): void
    {
        Config::set('mail.default', MailSetting::MODE_SMTP);

        $this->save([
            'send_mode' => '',
            'smtp_address' => 'db.example.com',
            'smtp_authorization' => '0',
        ]);

        MailSetting::applyConfigValues();

        $this->assertSame(MailSetting::MODE_SMTP, Config::get('mail.default'));
        $this->assertSame('db.example.com', Config::get('mail.mailers.smtp.host'));
        $this->assertNull(Config::get('mail.mailers.smtp.username'));
    }

    protected function save(array $values): void
    {
        MailSetting::set($values + [
            'send_mode' => MailSetting::MODE_SMTP,
            'sender_name' => 'Test',
            'sender_email' => 'test@example.com',
        ]);

        // Saving strips the field values from the cached instance, so read them back from the database
        MailSetting::clearInternalCache();
    }
}
