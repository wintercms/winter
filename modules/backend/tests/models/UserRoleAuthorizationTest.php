<?php

namespace Backend\Tests\Models;

use Backend\Controllers\Users;
use Backend\Facades\BackendAuth;
use Backend\Models\User;
use Backend\Models\UserRole;
use System\Tests\Bootstrap\PluginTestCase;
use System\Tests\Concerns\MigratesDatabaseOnce;
use Winter\Storm\Auth\AuthorizationException;
use Winter\Storm\Database\Model;
use Winter\Storm\Support\Facades\Config;

/**
 * Only superusers may create or change roles. Users with backend.manage_users may assign an existing role to the accounts they manage.
 */
class UserRoleAuthorizationTest extends PluginTestCase
{
    use MigratesDatabaseOnce;

    protected UserRole $role;
    protected User $manager;
    protected User $target;

    public function setUp(): void
    {
        parent::setUp();

        Config::set('cms.backendUri', 'backend');
        Config::set('cms.enableCsrfProtection', false);

        Model::unguard();
        $this->role = UserRole::create([
            'name' => 'Managers',
            'code' => 'managers',
            'permissions' => ['backend.manage_users' => 1],
        ]);
        $this->manager = $this->createUser('manager', $this->role->id);
        $this->target = $this->createUser('target', $this->role->id);
        Model::reguard();
    }

    protected function createUser(string $login, ?int $roleId = null, bool $isSuperUser = false): User
    {
        return User::create([
            'login' => $login,
            'email' => $login . '@test.test',
            'first_name' => ucfirst($login),
            'password' => 'TestPassword1',
            'password_confirmation' => 'TestPassword1',
            'is_activated' => true,
            'role_id' => $roleId,
            'is_superuser' => $isSuperUser,
        ]);
    }

    protected function createSuperuser(): User
    {
        return Model::unguarded(fn () => $this->createUser('owner', null, true));
    }

    /**
     * Saves a user through the Administrators form as the given user.
     */
    protected function saveForm(User $actor, array $data, ?User $record = null): void
    {
        $this->actingAs($actor);

        request()->setMethod('POST');
        request()->request->replace(['User' => $data]);

        $controller = new Users;
        $record ? $controller->update_onSave($record->id) : $controller->create_onSave();
    }

    protected function assertFormRefuses(array $data, ?User $record = null): void
    {
        $roles = UserRole::orderBy('id')->get()->toArray();
        $assignments = User::orderBy('id')->lists('role_id', 'id');

        $refused = false;
        try {
            $this->saveForm($this->manager, $data, $record);
        } catch (AuthorizationException $ex) {
            $refused = true;
        }

        $this->assertEquals($roles, UserRole::orderBy('id')->get()->toArray(), 'The stored roles changed');
        $this->assertEquals($assignments, User::orderBy('id')->lists('role_id', 'id'), 'The role assignments changed');
        $this->assertTrue($refused, 'The form did not refuse the request');
    }

    public function testFormRefusesRolePermissions(): void
    {
        $this->assertFormRefuses(['role' => ['permissions' => ['system.manage_updates' => 1]]], $this->target);
    }

    public function testFormRefusesRoleDescription(): void
    {
        $this->assertFormRefuses(['role' => ['description' => 'Changed']], $this->target);
    }

    public function testFormRefusesRoleMembers(): void
    {
        $this->assertFormRefuses(['role' => ['users' => [$this->target->id]]], $this->target);
    }

    public function testFormRefusesNewRoleForUserWithoutOne(): void
    {
        $user = Model::unguarded(fn () => $this->createUser('noroles'));

        $this->assertFormRefuses(['role' => ['name' => 'New role', 'code' => 'new-role']], $user);
    }

    public function testFormRefusesNewRoleForNewUser(): void
    {
        $this->assertFormRefuses([
            'login' => 'created',
            'email' => 'created@test.test',
            'first_name' => 'Created',
            'password' => 'TestPassword1',
            'password_confirmation' => 'TestPassword1',
            'role' => ['name' => 'New role', 'code' => 'new-role'],
        ]);

        $this->assertNull(User::where('login', 'created')->first());
    }

    public function testFormAssignsExistingRole(): void
    {
        $other = Model::unguarded(fn () => UserRole::create(['name' => 'Editors', 'code' => 'editors']));

        $this->saveForm($this->manager, ['first_name' => 'Renamed', 'role' => (string) $other->id], $this->target);

        $target = User::find($this->target->id);
        $this->assertEquals('Renamed', $target->first_name);
        $this->assertEquals($other->id, $target->role_id);
    }

    public function testManagerCannotChangeRole(): void
    {
        $this->actingAs($this->manager);

        foreach (['permissions' => ['system.manage_updates' => 1], 'code' => 'other', 'name' => 'Other', 'is_system' => true] as $attribute => $value) {
            $role = UserRole::find($this->role->id);
            $role->{$attribute} = $value;

            try {
                $role->save();
                $this->fail("The role's {$attribute} was saved");
            } catch (AuthorizationException $ex) {
                $this->assertEquals($this->role->fresh()->{$attribute}, UserRole::find($this->role->id)->{$attribute});
            }
        }
    }

    public function testManagerCannotCreateRole(): void
    {
        $this->actingAs($this->manager);

        $this->expectException(AuthorizationException::class);
        Model::unguarded(fn () => UserRole::create(['name' => 'New role', 'code' => 'new-role']));
    }

    public function testManagerCanSaveUnchangedRoles(): void
    {
        $this->actingAs($this->manager);

        $this->assertTrue(UserRole::find($this->role->id)->save());
        $this->assertTrue(UserRole::where('code', UserRole::CODE_DEVELOPER)->first()->save());
    }

    public function testSuperuserCanChangeRole(): void
    {
        $this->actingAs($this->createSuperuser());

        $role = UserRole::find($this->role->id);
        $role->permissions = ['system.manage_updates' => 1];
        $role->save();

        $this->assertEquals(['system.manage_updates' => 1], UserRole::find($this->role->id)->permissions);
    }

    public function testRoleCanBeChangedWithoutAuthenticatedUser(): void
    {
        BackendAuth::logout();

        $role = UserRole::find($this->role->id);
        $role->permissions = ['system.manage_updates' => 1];
        $role->save();

        $this->assertEquals(['system.manage_updates' => 1], UserRole::find($this->role->id)->permissions);
    }
}
