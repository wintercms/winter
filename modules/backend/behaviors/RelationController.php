<?php namespace Backend\Behaviors;

use Db;
use Lang;
use Request;
use Form as FormHelper;
use Backend\Classes\ControllerBehavior;
use Winter\Storm\Database\Model;
use Winter\Storm\Database\Models\DeferredBinding;
use ApplicationException;

/**
 * Uses a combination of lists and forms for managing Model relations.
 *
 * This behavior is implemented in the controller like so:
 *
 *     public $implement = [
 *         \Backend\Behaviors\RelationController::class,
 *     ];
 *
 *     public $relationConfig = 'config_relation.yaml';
 *
 * The `$relationConfig` property makes reference to the configuration
 * values as either a YAML file, located in the controller view directory,
 * or directly as a PHP array.
 *
 * @package winter\wn-backend-module
 * @author Alexey Bobkov, Samuel Georges
 */
class RelationController extends ControllerBehavior
{
    use \Backend\Traits\FormModelSaver;

    /**
     * @var const Postback parameter for the active relationship field.
     */
    const PARAM_FIELD = '_relation_field';

    /**
     * @var const Postback parameter for the active management mode.
     */
    const PARAM_MODE = '_relation_mode';

    /**
     * @var const Postback parameter for read only mode.
     */
    const PARAM_EXTRA_CONFIG = '_relation_extra_config';

    /**
     * @var Backend\Widgets\Search Reference to the search widget object.
     */
    protected $searchWidget;

    /**
     * @var Backend\Widgets\Toolbar Reference to the toolbar widget object.
     */
    protected $toolbarWidget;

    /**
     * @var Backend\Classes\WidgetBase Reference to the widget used for viewing (list or form).
     */
    protected $viewWidget;

    /**
     * @var \Backend\Widgets\Filter Reference to the view filter widget.
     */
    protected $viewFilterWidget;

    /**
     * @var Backend\Classes\WidgetBase Reference to the widget used for relation management.
     */
    protected $manageWidget;

    /**
     * @var \Backend\Widgets\Filter Reference to the manage filter widget.
     */
    protected $manageFilterWidget;

    /**
     * @var Backend\Classes\WidgetBase Reference to widget for relations with pivot data.
     */
    protected $pivotWidget;

    /**
     * @var array Properties that must exist for each relationship definition.
     */
    protected $requiredRelationProperties = ['label'];

    /**
     * @var array Configuration values that must exist when applying the primary config file.
     */
    protected $requiredConfig = [];

    /**
     * @var array Visible actions in context of the controller
     */
    protected $actions = [];

    /**
     * @var array Original configuration values
     */
    protected $originalConfig;

    /**
     * @var array Config provided by the relationRender method
     */
    protected $extraConfig;

    /**
     * @var bool Has the behavior been initialized.
     */
    protected $initialized = false;

    /**
     * @var string Relationship type
     */
    public $relationType;

    /**
     * @var string Relationship name
     */
    public $relationName;

    /**
     * @var Model Relationship model
     */
    public $relationModel;

    /**
     * @var Model Relationship object
     */
    public $relationObject;

    /**
     * @var Model The parent model of the relationship.
     */
    protected $model;

    /**
     * @var Model The relationship field as defined in the configuration.
     */
    protected $field;

    /**
     * @var string A unique alias to pass to widgets.
     */
    protected $alias;

    /**
     * @var array The set of buttons to display in view mode.
     */
    protected $toolbarButtons;

    /**
     * @var Model Reference to the model used for viewing (form only).
     */
    protected $viewModel;

    /**
     * @var string Relation has many (multi) or has one (single).
     */
    protected $viewMode;

    /**
     * @var string The title used for the manage popup.
     */
    protected $manageTitle;

    /**
     * @var string Management of relation as list, form, or pivot.
     */
    protected $manageMode;

    /**
     * @var string Force a certain view mode.
     */
    protected $forceViewMode;

    /**
     * @var string Force a certain manage mode.
     */
    protected $forceManageMode;

    /**
     * @var string The target that triggered an AJAX event (button, list)
     */
    protected $eventTarget;

    /**
     * @var int Primary id of an existing relation record.
     */
    protected $manageId;

    /**
     * @var int Foeign id of a selected pivot record.
     */
    protected $foreignId;

    /**
     * @var mixed Configuration for this behaviour
     */
    public $relationConfig = 'config_relation.yaml';

    /**
     * @var string Active session key, used for deferred bindings.
     */
    public $sessionKey;

    /**
     * @var bool Disables the ability to add, update, delete or create relations.
     */
    public $readOnly = false;

    /**
     * @var bool Defers all binding actions using a session key when it is available.
     */
    public $deferredBinding = false;

    /**
     * Behavior constructor
     * @param Backend\Classes\Controller $controller
     */
    public function __construct($controller)
    {
        parent::__construct($controller);

        $this->addJs('js/winter.relation.js', 'core');
        $this->addCss('css/relation.css', 'core');

        /*
         * Build configuration
         */
        $this->config = $this->originalConfig = $this->makeConfig($controller->relationConfig ?: $this->relationConfig, $this->requiredConfig);
    }

    /**
     * Validates the supplied field and initializes the relation manager.
     * @param string $field The relationship field.
     * @return string The active field name.
     */
    protected function validateField($field = null)
    {
        $field = $field ?: post(self::PARAM_FIELD);

        if ($field && $field != $this->field) {
            $this->initRelation($this->model, $field);
        }

        if (!$field && !$this->field) {
            throw new ApplicationException(Lang::get('backend::lang.relation.missing_definition', compact('field')));
        }

        return $field ?: $this->field;
    }

    /**
     * Prepares the view data.
     * @return void
     */
    public function prepareVars()
    {
        $this->vars['relationManageId'] = $this->manageId;
        $this->vars['relationLabel'] = $this->config->label ?: $this->field;
        $this->vars['relationManageTitle'] = $this->manageTitle;
        $this->vars['relationField'] = $this->field;
        $this->vars['relationType'] = $this->relationType;
        $this->vars['relationSearchWidget'] = $this->searchWidget;
        $this->vars['relationManageFilterWidget'] = $this->manageFilterWidget;
        $this->vars['relationViewFilterWidget'] = $this->viewFilterWidget;
        $this->vars['relationToolbarWidget'] = $this->toolbarWidget;
        $this->vars['relationManageMode'] = $this->manageMode;
        $this->vars['relationManageWidget'] = $this->manageWidget;
        $this->vars['relationToolbarButtons'] = $this->toolbarButtons;
        $this->vars['relationViewMode'] = $this->viewMode;
        $this->vars['relationViewWidget'] = $this->viewWidget;
        $this->vars['relationViewModel'] = $this->viewModel;
        $this->vars['relationPivotWidget'] = $this->pivotWidget;
        $this->vars['relationSessionKey'] = $this->relationGetSessionKey();
        $this->vars['relationExtraConfig'] = $this->extraConfig;
    }

    /**
     * The controller action is responsible for supplying the parent model
     * so it's action must be fired. Additionally, each AJAX request must
     * supply the relation's field name (_relation_field).
     */
    protected function beforeAjax()
    {
        if ($this->initialized) {
            return;
        }

        $this->controller->pageAction();
        if ($fatalError = $this->controller->getFatalError()) {
            throw new ApplicationException($fatalError);
        }

        $this->validateField();
        $this->prepareVars();
        $this->initialized = true;
    }

    /**
     * Abort the request with an access-denied code if the relation is read only
     */
    protected function abortIfReadOnly(): void
    {
        if ($this->readOnly) {
            abort(403);
        }
    }

    //
    // Interface
    //

    /**
     * Prepare the widgets used by this behavior
     * @param Model $model
     * @param string $field
     * @return void
     */
    public function initRelation($model, $field = null)
    {
        if ($field == null) {
            $field = post(self::PARAM_FIELD);
        }

        $this->config = $this->originalConfig;
        $this->model = $model;
        $this->field = $field;

        if ($field == null) {
            return;
        }

        if (!$this->model) {
            throw new ApplicationException(Lang::get('backend::lang.relation.missing_model', [
                'class' => get_class($this->controller),
            ]));
        }

        if (!$this->model instanceof Model) {
            throw new ApplicationException(Lang::get('backend::lang.model.invalid_class', [
                'model' => get_class($this->model),
                'class' => get_class($this->controller),
            ]));
        }

        if (!$this->getConfig($field)) {
            throw new ApplicationException(Lang::get('backend::lang.relation.missing_definition', compact('field')));
        }

        if ($extraConfig = post(self::PARAM_EXTRA_CONFIG)) {
            $this->applyExtraConfig($extraConfig);
        }

        $this->alias = camel_case('relation ' . $field);
        $this->config = $this->makeConfig($this->getConfig($field), $this->requiredRelationProperties);
        $this->controller->relationExtendConfig($this->config, $this->field, $this->model);

        /*
         * Relationship details
         */
        $this->relationName = $field;
        $this->relationType = $this->model->getRelationType($field);
        $this->relationObject = $this->model->{$field}();
        $this->relationModel = $this->relationObject->getRelated();

        $this->manageId = post('manage_id');
        $this->foreignId = post('foreign_id');
        $this->readOnly = (bool) $this->getConfig('readOnly');
        $this->deferredBinding = $this->getConfig('deferredBinding') || !$this->model->exists;
        $this->viewMode = $this->evalViewMode();
        $this->manageMode = $this->evalManageMode();
        $this->manageTitle = $this->evalManageTitle();
        $this->toolbarButtons = $this->evalToolbarButtons();

        /*
         * Toolbar widget
         */
        if ($this->toolbarWidget = $this->makeToolbarWidget()) {
            $this->toolbarWidget->bindToController();
        }

        /*
         * Search widget
         */
        if ($this->searchWidget = $this->makeSearchWidget()) {
            $this->searchWidget->bindToController();
        }

        /*
         * Filter widgets (optional)
         */
        if ($this->manageFilterWidget = $this->makeFilterWidget('manage')) {
            $this->controller->relationExtendManageFilterWidget($this->manageFilterWidget, $this->field, $this->model);
            $this->manageFilterWidget->bindToController();
        }

        if ($this->viewFilterWidget = $this->makeFilterWidget('view')) {
            $this->controller->relationExtendViewFilterWidget($this->viewFilterWidget, $this->field, $this->model);
            $this->viewFilterWidget->bindToController();
        }

        /*
         * View widget
         *
         * @event relation.extendViewWidget
         * Called when the relation viewWidget is created
         *
         * Example usage:
         *
         *     $controller->bindEvent('relation.extendViewWidget', function (\Backend\Widgets\Lists|\Backend\Widgets\Form $widget, string $field, \Winter\Storm\Database\Model $model) {
         *         if ($field === 'myRelationField') {
         *             $widget->model->bindEvent('list.extendColumns', function ($widget) {
         *                 $widget->addColumns([
         *                      'myNewColumn' => ['label' => 'My New Column'],
         *                 ]);
         *             });
         *         }
         *     });
         */
        if ($this->viewWidget = $this->makeViewWidget()) {
            $this->controller->bindEvent('relation.extendViewWidget', [$this->controller, 'relationExtendViewWidget']);
            $this->controller->fireEvent('relation.extendViewWidget', [$this->viewWidget, $this->field, $this->model], halt:true);
            $this->viewWidget->bindToController();
        }

        /*
         * Manage widget
         *
         * @event relation.extendManageWidget
         * Called when the relation manageWidget is created
         *
         * Example usage:
         *
         *     $controller->bindEvent('relation.extendManageWidget', function (\Backend\Widgets\Lists|\Backend\Widgets\Form $widget, string $field, \Winter\Storm\Database\Model $model) {
         *         if ($field === 'myRelationField') {
         *             $widget->model->bindEvent('model.form.filterFields', function ($widget, $fields, $context) {
         *                 if (isset($fields->myFormField)) {
         *                     $fields->myFormField->hidden = true;
         *                 }
         *             });
         *         }
         *     });
         */
        if ($this->manageWidget = $this->makeManageWidget()) {
            $this->controller->bindEvent('relation.extendManageWidget', [$this->controller, 'relationExtendManageWidget']);
            $this->controller->fireEvent('relation.extendManageWidget', [$this->manageWidget, $this->field, $this->model], halt:true);
            $this->manageWidget->bindToController();
        }

        /*
         * Pivot widget
         *
         * @event relation.extendPivotWidget
         * Called when the relation pivotWidget is created
         *
         * Example usage:
         *
         *     $controller->bindEvent('relation.extendPivotWidget', function (\Backend\Widgets\Form $widget, string $field, \Winter\Storm\Database\Model $model) {
         *         if ($field === 'myRelationField') {
         *             $widget->model->bindEvent('form.extendFields', function ($widget) {
         *                 $widget->addFields([
         *                     'myNewPivotField' => ['label' => 'My New Pivot Field'],
         *                 ]);
         *             });
         *         }
         *     });
         */
        if ($this->manageMode === 'pivot' && $this->pivotWidget = $this->makePivotWidget()) {
            $this->controller->bindEvent('relation.extendPivotWidget', [$this->controller, 'relationExtendPivotWidget']);
            $this->controller->fireEvent('relation.extendPivotWidget', [$this->pivotWidget, $this->field, $this->model], halt:true);
            $this->pivotWidget->bindToController();
        }
    }

    /**
     * Renders the relationship manager.
     * @param string $field The relationship field.
     * @param array $options
     * @return string Rendered HTML for the relationship manager.
     */
    public function relationRender($field, $options = [])
    {
        /*
         * Session key
         */
        if (is_string($options)) {
            $options = ['sessionKey' => $options];
        }

        if (isset($options['sessionKey'])) {
            $this->sessionKey = $options['sessionKey'];
        }

        /*
         * Apply options and extra config
         */
        $allowConfig = ['readOnly', 'recordUrl', 'recordOnClick'];
        $extraConfig = array_only($options, $allowConfig);
        $this->extraConfig = $extraConfig;
        $this->applyExtraConfig($extraConfig, $field);

        /*
         * Initialize
         */
        $this->validateField($field);
        $this->prepareVars();

        /*
         * Determine the partial to use based on the supplied section option
         */
        $section = $options['section'] ?? null;
        switch (strtolower((string) $section)) {
            case 'toolbar':
                return $this->toolbarWidget ? $this->toolbarWidget->render() : null;

            case 'view':
                return $this->relationMakePartial('view');

            default:
                return $this->relationMakePartial('container');
        }
    }

    /**
     * Refreshes the relation container only, useful for returning in custom AJAX requests.
     * @param  string $field Relation definition.
     * @return array The relation element selector as the key, and the relation view contents are the value.
     */
    public function relationRefresh($field = null)
    {
        $field = $this->validateField($field);

        $result = ['#'.$this->relationGetId('view') => $this->relationRenderView($field)];
        if ($toolbar = $this->relationRenderToolbar($field)) {
            $result['#'.$this->relationGetId('toolbar')] = $toolbar;
        }

        if ($eventResult = $this->controller->relationExtendRefreshResults($field)) {
            $result = $eventResult + $result;
        }

        return $result;
    }

    /**
     * Renders the toolbar only.
     * @param string $field The relationship field.
     * @return string Rendered HTML for the toolbar.
     */
    public function relationRenderToolbar($field = null)
    {
        return $this->relationRender($field, ['section' => 'toolbar']);
    }

    /**
     * Renders the view only.
     * @param string $field The relationship field.
     * @return string Rendered HTML for the view.
     */
    public function relationRenderView($field = null)
    {
        return $this->relationRender($field, ['section' => 'view']);
    }

    /**
     * Controller accessor for making partials within this behavior.
     * @param string $partial
     * @param array $params
     * @return string Partial contents
     */
    public function relationMakePartial($partial, $params = [])
    {
        $contents = $this->controller->makePartial('relation_'.$partial, $params + $this->vars, false);
        if (!$contents) {
            $contents = $this->makePartial($partial, $params);
        }

        return $contents;
    }

    /**
     * Returns a unique ID for this relation and field combination.
     * @param string $suffix A suffix to use with the identifier.
     * @return string
     */
    public function relationGetId($suffix = null)
    {
        $id = class_basename($this);
        if ($this->field) {
            $id .= '-' . $this->field;
        }

        if ($suffix !== null) {
            $id .= '-' . $suffix;
        }

        return $this->controller->getId($id);
    }

    /**
     * Returns the active session key.
     */
    public function relationGetSessionKey($force = false)
    {
        if ($this->sessionKey && !$force) {
            return $this->sessionKey;
        }

        if (post('_relation_session_key')) {
            return $this->sessionKey = post('_relation_session_key');
        }

        if (post('_session_key')) {
            return $this->sessionKey = post('_session_key');
        }

        return $this->sessionKey = FormHelper::getSessionKey();
    }

    /**
     * Present a sortable relation's records in their stored order while operating in
     * deferred mode.
     *
     * When the relation is deferred, withDeferred() builds the query in "orphan" mode and
     * cannot order by (or even surface) the pivot sort column. The sort order therefore has
     * to be resolved in PHP from the deferred_bindings pivot_data (which overrides any
     * already-committed pivot rows), written onto each record's in-memory pivot, and the
     * collection re-sorted. This keeps the Lists widget completely relation-agnostic - it
     * just reads the pivot[sort_order] path as usual.
     */
    protected function applyDeferredRelationOrder($records)
    {
        if (!$this->deferredBinding || !$this->model->isSortableRelation($this->relationName)) {
            return $records;
        }

        $column = $this->model->getRelationSortOrderColumn($this->relationName);
        $sessionKey = $this->relationGetSessionKey();
        $map = [];

        /*
         * Committed pivot rows (none when the parent record does not yet exist).
         */
        if ($this->model->exists) {
            $relation = $this->model->{$this->relationName}();
            $query = Db::table($relation->getTable())
                ->where($relation->getForeignPivotKeyName(), $this->model->getKey());

            // Constrain morphToMany pivots by the parent morph type.
            if (method_exists($relation, 'getMorphType') && method_exists($relation, 'getMorphClass')) {
                $query->where($relation->getMorphType(), $relation->getMorphClass());
            }

            $map = $query
                ->pluck($column, $relation->getRelatedPivotKeyName())
                ->map(function ($value) {
                    return (int) $value;
                })
                ->all();
        }

        /*
         * Deferred "bind" rows override the committed order.
         */
        $bindings = DeferredBinding::where('master_type', get_class($this->model))
            ->where('master_field', $this->relationName)
            ->where('session_key', $sessionKey)
            ->where('is_bind', 1)
            ->get();

        foreach ($bindings as $binding) {
            $pivotData = $binding->pivot_data ?: [];
            if (array_key_exists($column, $pivotData)) {
                $map[$binding->slave_id] = (int) $pivotData[$column];
            }
        }

        foreach ($records as $record) {
            if (array_key_exists($record->getKey(), $map)) {
                $record->pivot->{$column} = $map[$record->getKey()];
            }
        }

        return $records->sortBy(function ($record) use ($column) {
            // Deferred records not yet assigned an order sort to the end.
            return $record->pivot->{$column} ?? PHP_INT_MAX;
        })->values();
    }

    //
    // Widgets
    //

    /**
     * Initialize a filter widget
     *
     * @param $type string Either 'manage' or 'view'
     * @return \Backend\Classes\WidgetBase|null
     */
    protected function makeFilterWidget($type)
    {
        if (!$this->getConfig($type . '[filter]')) {
            return null;
        }

        $filterConfig = $this->makeConfig($this->getConfig($type . '[filter]'));
        $filterConfig->alias = $this->alias . ucfirst($type) . 'Filter';
        $filterWidget = $this->makeWidget('Backend\Widgets\Filter', $filterConfig);

        return $filterWidget;
    }


    protected function makeToolbarWidget()
    {
        $defaultConfig = [];

        /*
         * Add buttons to toolbar
         */
        $defaultButtons = null;

        if (!$this->readOnly && $this->toolbarButtons) {
            $defaultButtons = '~/modules/backend/behaviors/relationcontroller/partials/_toolbar.php';
        }

        $defaultConfig['buttons'] = $this->getConfig('view[toolbarPartial]', $defaultButtons);

        /*
         * Make config
         */
        $toolbarConfig = $this->makeConfig($this->getConfig('toolbar', $defaultConfig));
        $toolbarConfig->alias = $this->alias . 'Toolbar';

        /*
         * Add search to toolbar
         */
        $useSearch = $this->viewMode === 'multi' && $this->getConfig('view[showSearch]');

        if ($useSearch) {
            $toolbarConfig->search = $this->getSearchConfig('view[search]');
        }

        /*
         * No buttons, no search should mean no toolbar
         */
        if (empty($toolbarConfig->search) && empty($toolbarConfig->buttons)) {
            return;
        }

        $toolbarWidget = $this->makeWidget('Backend\Widgets\Toolbar', $toolbarConfig);
        $toolbarWidget->cssClasses[] = 'list-header';

        return $toolbarWidget;
    }

    protected function getSearchConfig($key)
    {
        $config = $this->getConfig($key);
        $searchConfig = $this->makeConfig();

        $searchConfig->prompt = array_get($config, 'prompt', 'backend::lang.list.search_prompt');
        $searchConfig->mode = array_get($config, 'mode', 'all');
        $searchConfig->scope = array_get($config, 'scope');
        $searchConfig->searchOnEnter = array_get($config, 'searchOnEnter', false);

        return $searchConfig;
    }

    protected function makeSearchWidget()
    {
        if (!$this->getConfig('manage[showSearch]')) {
            return null;
        }

        $config = $this->getSearchConfig('manage[search]');
        $config->alias = $this->alias . 'ManageSearch';
        $config->growable = false;

        $widget = $this->makeWidget('Backend\Widgets\Search', $config);
        $widget->cssClasses[] = 'recordfinder-search';

        /*
         * Persist the search term across AJAX requests only
         */
        if (!Request::ajax()) {
            $widget->setActiveTerm(null);
        }

        return $widget;
    }

    protected function makeViewWidget()
    {
        $widget = null;

        /*
         * Multiple (has many, belongs to many)
         */
        if ($this->viewMode === 'multi') {
            $config = $this->makeConfigForMode('view', 'list');
            $config->model = $this->relationModel;
            $config->alias = $this->alias . 'ViewList';
            $config->showSetup = $this->getConfig('view[showSetup]', true);
            $config->showSorting = $this->getConfig('view[showSorting]', true);
            $config->defaultSort = $this->getConfig('view[defaultSort]');
            $config->recordsPerPage = $this->getConfig('view[recordsPerPage]');
            $config->showPageNumbers = $this->getConfig('view[showPageNumbers]', true);
            $config->showCheckboxes = $this->getConfig('view[showCheckboxes]', !$this->readOnly);
            /*
             * Whole-query selection is not available on relation lists: the relation handlers
             * resolve their records from post('checked'), and relationRefresh() replaces the
             * element the selection state lives on, so the banner would promise records that
             * no action would touch.
             */
            $config->selectAllMatching = false;
            $config->recordUrl = $this->getConfig('view[recordUrl]');
            $config->customViewPath = $this->getConfig('view[customViewPath]');
            $config->noRecordsMessage = $this->getConfig('view[noRecordsMessage]');

            $defaultOnClick = sprintf(
                "$.wn.relationBehavior.clickViewListRecord(':%s', '%s', '%s')",
                $this->relationModel->getKeyName(),
                $this->relationGetId(),
                $this->relationGetSessionKey()
            );

            if ($config->recordUrl) {
                $defaultOnClick = null;
            }
            elseif (
                !$this->makeConfigForMode('manage', 'form', false) &&
                !$this->makeConfigForMode('pivot', 'form', false)
            ) {
                $defaultOnClick = null;
            }

            $config->recordOnClick = $this->getConfig('view[recordOnClick]', $defaultOnClick);

            if ($emptyMessage = $this->getConfig('emptyMessage')) {
                $config->noRecordsMessage = $emptyMessage;
            }

            /*
             * Drag-and-drop reordering - requires the parent model to use the
             * HasSortableRelations trait and to declare this relation in $sortableRelations.
             */
            $sortable = $this->getConfig('view[sortable]', false);
            if ($sortable) {
                if (
                    !in_array(\Winter\Storm\Database\Traits\HasSortableRelations::class, class_uses_recursive($this->model))
                    || !$this->model->isSortableRelation($this->relationName)
                ) {
                    throw new ApplicationException(sprintf(
                        'To use "sortable" on the "%s" relation, the model "%s" must use the %s trait and declare the relation in $sortableRelations.',
                        $this->relationName,
                        get_class($this->model),
                        \Winter\Storm\Database\Traits\HasSortableRelations::class
                    ));
                }

                /*
                 * Drag-and-drop reordering presents every record in a single fixed order, so it
                 * cannot coexist with features that show a partial or re-ordered view. Reject
                 * those combinations up front rather than silently producing a wrong order.
                 */
                $conflicts = array_keys(array_filter([
                    'showSearch'     => $this->getConfig('view[showSearch]'),
                    'filter'         => $this->getConfig('view[filter]'),
                    'recordsPerPage' => $this->getConfig('view[recordsPerPage]'),
                    'defaultSort'    => $this->getConfig('view[defaultSort]'),
                ]));
                if ($conflicts) {
                    throw new ApplicationException(sprintf(
                        'The "%s" relation cannot combine "sortable" with: %s. Drag-and-drop reordering requires the whole relation in a fixed order. Remove these options, or use the ReorderController for a dedicated reordering page.',
                        $this->relationName,
                        implode(', ', $conflicts)
                    ));
                }

                $config->sortable = true;
            }

            $widget = $this->makeWidget('Backend\Widgets\Lists', $config);

            /*
             * Persist reordering and, in deferred mode, present records in their dragged order.
             */
            if ($sortable) {
                $widget->bindEvent('list.reorder', function ($ids, $orders) {
                    /*
                     * Reordering writes to the relation, so it follows readOnly like every other
                     * relation write. The refusal belongs here rather than on the list's
                     * `sortable` flag, which also decides whether the list presents the records
                     * in the relation's stored order or applies a sort order of its own.
                     */
                    $this->abortIfReadOnly();

                    $sessionKey = $this->deferredBinding ? $this->relationGetSessionKey() : null;
                    $this->model->setRelationOrder($this->relationName, $ids, $orders, $sessionKey);
                });

                $widget->bindEvent('list.extendRecords', function ($records) {
                    return $this->applyDeferredRelationOrder($records);
                });
            }

            /*
             * Apply defined constraints
             */
            if ($sqlConditions = $this->getConfig('view[conditions]')) {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($sqlConditions) {
                    $query->whereRaw($sqlConditions);
                });
            }
            elseif ($scopeMethod = $this->getConfig('view[scope]')) {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($scopeMethod) {
                    $query->$scopeMethod($this->model);
                });
            }
            else {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($widget) {
                    $this->relationObject->addDefinedConstraintsToQuery($query);
                    if ($widget->getSortColumn()) {
                        $query->getQuery()->orders = [];
                    }
                });
            }

            /*
             * Constrain the query by the relationship and deferred items
             */
            $widget->bindEvent('list.extendQuery', function ($query) {
                $this->relationObject->setQuery($query);

                $sessionKey = $this->deferredBinding ? $this->relationGetSessionKey() : null;

                if ($sessionKey) {
                    $this->relationObject->withDeferred($sessionKey);
                }
                elseif ($this->model->exists) {
                    $this->relationObject->addConstraints();
                }

                /*
                 * Allows pivot data to enter the fray
                 */
                if ($this->relationType === 'belongsToMany'
                    || $this->relationType === 'morphToMany'
                    || $this->relationType === 'morphedByMany'
                ) {
                    $this->relationObject->setQuery($query->getQuery());

                    /*
                     * In deferred mode withDeferred() builds the query in "orphan" mode with no
                     * pivot join, so the relation's pivot-based order clause is invalid SQL.
                     * Sortable relations are ordered in PHP instead (applyDeferredRelationOrder()).
                     */
                    if ($sessionKey && $this->getConfig('view[sortable]', false)) {
                        $query->reorder();
                        $this->relationObject->reorder();
                    }

                    return $this->relationObject;
                }
            });

            /*
             * Constrain the list by the search widget, if available
             */
            if ($this->toolbarWidget && $this->getConfig('view[showSearch]')
                && $searchWidget = $this->toolbarWidget->getSearchWidget()
            ) {
                $searchWidget->bindEvent('search.submit', function () use ($widget, $searchWidget) {
                    $widget->setSearchTerm($searchWidget->getActiveTerm());
                    return $widget->onRefresh();
                });

                $widget->setSearchOptions([
                    'mode' => $searchWidget->mode,
                    'scope' => $searchWidget->scope,
                ]);

                /*
                 * Persist the search term across AJAX requests only
                 */
                if (Request::ajax()) {
                    $widget->setSearchTerm($searchWidget->getActiveTerm());
                }
                else {
                    $searchWidget->setActiveTerm(null);
                }
            }

            /*
             * Link the Filter Widget to the List Widget
             */
            if ($this->viewFilterWidget) {
                $this->viewFilterWidget->bindEvent('filter.update', function () use ($widget) {
                    return $widget->onFilter();
                });

                // Apply predefined filter values
                $widget->addFilter([$this->viewFilterWidget, 'applyAllScopesToQuery']);
            }
        }
        /*
         * Single (belongs to, has one)
         */
        elseif ($this->viewMode === 'single') {
            $this->viewModel = $this->relationObject->getResults()
                ?: $this->relationModel;

            $config = $this->makeConfigForMode('view', 'form');
            $config->model = $this->viewModel;
            $config->arrayName = class_basename($this->relationModel);
            $config->context = 'relation';
            $config->alias = $this->alias . 'ViewForm';

            $widget = $this->makeWidget('Backend\Widgets\Form', $config);
            $widget->previewMode = true;
        }

        return $widget;
    }

    protected function makeManageWidget()
    {
        $widget = null;

        /*
         * List / Pivot
         */
        if ($this->manageMode === 'list' || $this->manageMode === 'pivot') {
            $isPivot = $this->manageMode === 'pivot';

            $config = $this->makeConfigForMode('manage', 'list');
            $config->model = $this->relationModel;
            $config->alias = $this->alias . 'ManageList';
            $config->showSetup = $this->getConfig('manage[showSetup]', !$isPivot);
            $config->showCheckboxes = $this->getConfig('manage[showCheckboxes]', !$isPivot);
            /*
             * Whole-query selection is not available on relation lists: the relation handlers
             * resolve their records from post('checked'), and relationRefresh() replaces the
             * element the selection state lives on, so the banner would promise records that
             * no action would touch.
             */
            $config->selectAllMatching = false;
            $config->showSorting = $this->getConfig('manage[showSorting]', !$isPivot);
            $config->defaultSort = $this->getConfig('manage[defaultSort]');
            $config->recordsPerPage = $this->getConfig('manage[recordsPerPage]');
            $config->showPageNumbers = $this->getConfig('manage[showPageNumbers]', true);
            $config->noRecordsMessage = $this->getConfig('manage[noRecordsMessage]');

            if ($this->viewMode === 'single') {
                $config->showCheckboxes = false;
                $config->recordOnClick = sprintf(
                    "$.wn.relationBehavior.clickManageListRecord(':%s', '%s', '%s')",
                    $this->relationModel->getKeyName(),
                    $this->relationGetId(),
                    $this->relationGetSessionKey()
                );
            }
            elseif ($config->showCheckboxes) {
                $config->recordOnClick = "$.wn.relationBehavior.toggleListCheckbox(this)";
            }
            elseif ($isPivot) {
                $config->recordOnClick = sprintf(
                    "$.wn.relationBehavior.clickManagePivotListRecord(':%s', '%s', '%s')",
                    $this->relationModel->getKeyName(),
                    $this->relationGetId(),
                    $this->relationGetSessionKey()
                );
            }

            $widget = $this->makeWidget('Backend\Widgets\Lists', $config);

            /*
             * Apply defined constraints
             */
            if ($sqlConditions = $this->getConfig('manage[conditions]')) {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($sqlConditions) {
                    $query->whereRaw($sqlConditions);
                });
            }
            elseif ($scopeMethod = $this->getConfig('manage[scope]')) {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($scopeMethod) {
                    $query->$scopeMethod($this->model);
                });
            }
            else {
                $widget->bindEvent('list.extendQueryBefore', function ($query) use ($widget) {
                    $this->relationObject->addDefinedConstraintsToQuery($query);
                    if ($widget->getSortColumn()) {
                        $query->getQuery()->orders = [];
                    }
                });
            }

            /*
             * Link the Search Widget to the List Widget
             */
            if ($this->searchWidget) {
                $this->searchWidget->bindEvent('search.submit', function () use ($widget) {
                    $widget->setSearchTerm($this->searchWidget->getActiveTerm());
                    return $widget->onRefresh();
                });

                $widget->setSearchOptions([
                    'mode' => $this->searchWidget->mode,
                    'scope' => $this->searchWidget->scope,
                ]);

                /*
                 * Persist the search term across AJAX requests only
                 */
                if (Request::ajax()) {
                    $widget->setSearchTerm($this->searchWidget->getActiveTerm());
                }
            }

            /*
             * Link the Filter Widget to the List Widget
             */
            if ($this->manageFilterWidget) {
                $this->manageFilterWidget->bindEvent('filter.update', function () use ($widget) {
                    return $widget->onFilter();
                });

                // Apply predefined filter values
                $widget->addFilter([$this->manageFilterWidget, 'applyAllScopesToQuery']);
            }
        }
        /*
         * Form
         */
        elseif ($this->manageMode === 'form') {
            if (!$config = $this->makeConfigForMode('manage', 'form', false)) {
                return null;
            }

            $config->model = $this->relationModel;
            $config->arrayName = class_basename($this->relationModel);
            $config->context = $this->evalFormContext('manage', !!$this->manageId);
            $config->alias = $this->alias . 'ManageForm';

            /*
             * Existing record
             */
            if ($this->manageId) {
                $model = $this->relationFindModel($this->manageId);
                if ($model) {
                    $config->model = $model;
                } else {
                    throw new ApplicationException(Lang::get('backend::lang.model.not_found', [
                        'class' => get_class($config->model),
                        'id' => $this->manageId,
                    ]));
                }
            }

            $widget = $this->makeWidget('Backend\Widgets\Form', $config);
            $widget->previewMode = $this->readOnly;
        }

        if (!$widget) {
            return null;
        }

        /*
         * Exclude existing relationships
         */
        if ($this->manageMode === 'pivot' || $this->manageMode === 'list') {
            $widget->bindEvent('list.extendQuery', function ($query) {
                /*
                 * Where not in the current list of related records
                 */
                $existingIds = $this->findExistingRelationIds();
                if (count($existingIds)) {
                    $query->whereNotIn($this->relationModel->getQualifiedKeyName(), $existingIds);
                }
            });
        }

        return $widget;
    }

    protected function makePivotWidget()
    {
        $config = $this->makeConfigForMode('pivot', 'form');
        $config->model = $this->relationModel;
        $config->arrayName = class_basename($this->relationModel);
        $config->context = $this->evalFormContext('pivot', !!$this->manageId);
        $config->alias = $this->alias . 'ManagePivotForm';

        $foreignKeyName = $this->relationModel->getQualifiedKeyName();

        /*
         * Existing record
         */
        if ($this->manageId) {
            $hydratedModel = $this->relationObject->where($foreignKeyName, $this->manageId)->first();

            if ($hydratedModel) {
                $config->model = $hydratedModel;
            } else {
                throw new ApplicationException(Lang::get('backend::lang.model.not_found', [
                    'class' => get_class($config->model),
                    'id' => $this->manageId,
                ]));
            }
        }
        /*
         * New record
         */
        else {
            if ($this->foreignId) {
                $foreignModel = $this->relationFindAddableModels((array) $this->foreignId)->first();

                if (!$foreignModel) {
                    throw new ApplicationException(Lang::get('backend::lang.model.not_found', [
                        'class' => get_class($config->model),
                        'id' => is_array($this->foreignId) ? implode(', ', $this->foreignId) : $this->foreignId,
                    ]));
                }

                $foreignModel->exists = false;
                $config->model = $foreignModel;
            }

            $pivotModel = $this->relationObject->newPivot();
            $config->model->setRelation('pivot', $pivotModel);
        }

        $widget = $this->makeWidget('Backend\Widgets\Form', $config);
        $widget->previewMode = $this->readOnly;

        return $widget;
    }

    //
    // AJAX (Buttons)
    //

    public function onRelationButtonAdd()
    {
        $this->eventTarget = 'button-add';

        return $this->onRelationManageForm();
    }

    public function onRelationButtonCreate()
    {
        $this->eventTarget = 'button-create';

        return $this->onRelationManageForm();
    }

    public function onRelationButtonDelete()
    {
        return $this->onRelationManageDelete();
    }

    public function onRelationButtonLink()
    {
        $this->eventTarget = 'button-link';

        return $this->onRelationManageForm();
    }

    public function onRelationButtonRefresh()
    {
        $this->beforeAjax();
        return $this->relationRefresh();
    }

    public function onRelationButtonUnlink()
    {
        return $this->onRelationManageRemove();
    }

    public function onRelationButtonRemove()
    {
        return $this->onRelationManageRemove();
    }

    public function onRelationButtonUpdate()
    {
        $this->eventTarget = 'button-update';

        return $this->onRelationManageForm();
    }

    //
    // AJAX (List events)
    //

    public function onRelationClickManageList()
    {
        return $this->onRelationManageAdd();
    }

    public function onRelationClickManageListPivot()
    {
        return $this->onRelationManagePivotForm();
    }

    public function onRelationClickViewList()
    {
        $this->eventTarget = 'list';
        return $this->onRelationManageForm();
    }

    //
    // AJAX
    //

    public function onRelationManageForm()
    {
        $this->beforeAjax();

        if ($this->manageMode === 'pivot' && $this->manageId) {
            return $this->onRelationManagePivotForm();
        }

        // The form should not share its session key with the parent
        $this->vars['newSessionKey'] = str_random(40);

        $view = 'manage_' . $this->manageMode;

        return $this->relationMakePartial($view);
    }

    /**
     * Create a new related model
     */
    public function onRelationManageCreate()
    {
        $this->forceManageMode = 'form';
        $this->beforeAjax();
        $this->abortIfReadOnly();
        $saveData = $this->manageWidget->getSaveData();
        $sessionKey = $this->deferredBinding ? $this->relationGetSessionKey(true) : null;

        if ($this->viewMode === 'multi') {
            $newModel = $this->relationModel;

            /*
             * In special cases, has one/many will require a foreign key set
             * to pass any constraints imposed by the database. This emulates
             * the "create" method on the relation object.
             */
            if (in_array($this->relationType, ['hasOne', 'hasMany'])) {
                $newModel->setAttribute(
                    $this->relationObject->getForeignKeyName(),
                    $this->relationObject->getParentKey()
                );
            }

            // Handle Pivot Data when creating related records
            $isPivot = false;
            if (
                in_array($this->relationType, ['belongsToMany', 'morphToMany', 'morphedByMany'])
                && !empty($saveData['pivot'])
            ) {
                $isPivot = true;
                $pivotModel = $this->relationObject->newPivot();
                $newModel->setRelation('pivot', $pivotModel);
            }

            $modelsToSave = $this->prepareModelsToSave($newModel, $saveData);

            foreach ($modelsToSave as $modelToSave) {
                if ($modelToSave instanceof \Winter\Storm\Database\Pivot) {
                    $pivotData = $modelToSave->getAttributes();
                    continue;
                }

                $modelToSave->save(null, $this->manageWidget->getSessionKey());
            }

            if ($isPivot && !empty($pivotData)) {
                $this->relationObject->add($newModel, $sessionKey, $pivotData);
            } else {
                $this->relationObject->add($newModel, $sessionKey);
            }
        } elseif ($this->viewMode === 'single') {
            $newModel = $this->viewModel = $this->viewWidget->model = $this->manageWidget->model;
            $this->viewWidget->setFormValues($saveData);

            /*
             * Has one relations will save as part of the add() call.
             */
            if ($this->deferredBinding || $this->relationType != 'hasOne') {
                $newModel->save(null, $this->manageWidget->getSessionKey());
            }

            if ($this->relationType === 'hasOne') {
                // Unassign previous relation if one is already assigned
                $relation = $this->relationObject->getParent()->{$this->relationName} ?? null;

                if ($relation) {
                    $this->relationObject->remove($relation, $sessionKey);
                }
            }

            $this->relationObject->add($newModel, $sessionKey);

            /*
             * Belongs to relations won't save when using add() so
             * it should occur if the conditions are right.
             */
            if (!$this->deferredBinding && $this->relationType === 'belongsTo') {
                $parentModel = $this->relationObject->getParent();
                if ($parentModel->exists) {
                    $parentModel->save();
                }
            }
        }

        return $this->relationRefresh();
    }

    /**
     * Updated an existing related model's fields
     */
    public function onRelationManageUpdate()
    {
        $this->forceManageMode = 'form';
        $this->beforeAjax();
        $this->abortIfReadOnly();
        $saveData = $this->manageWidget->getSaveData();

        if ($this->viewMode === 'multi') {
            $model = $this->manageWidget->model;
            $modelsToSave = $this->prepareModelsToSave($model, $saveData);
            foreach ($modelsToSave as $modelToSave) {
                $modelToSave->save(null, $this->manageWidget->getSessionKey());
            }
        }
        elseif ($this->viewMode === 'single') {
            // Ensure that the view widget model is the same instance as the manage widget model
            // since they will technically be different object instances in this context as
            // $viewWidet->model is populated by $this->relationObject->getResults() and
            // $manageWidget->model is populated by $this->relationModel->find($manageId);
            $this->viewModel = $this->viewWidget->model = $this->manageWidget->model;

            $this->viewWidget->setFormValues($saveData);
            $this->viewModel->save(null, $this->manageWidget->getSessionKey());
        }

        return $this->relationRefresh();
    }

    /**
     * Delete an existing related model completely
     */
    public function onRelationManageDelete()
    {
        $this->beforeAjax();
        $this->abortIfReadOnly();

        /*
         * Multiple (has many, belongs to many)
         */
        if ($this->viewMode === 'multi') {
            if (($checkedIds = post('checked')) && is_array($checkedIds)) {
                foreach ($this->relationFindModels($checkedIds) as $obj) {
                    $obj->delete();
                }
            }
        }
        /*
         * Single (belongs to, has one)
         */
        elseif ($this->viewMode === 'single') {
            $relatedModel = $this->viewModel;
            if ($relatedModel->exists) {
                $relatedModel->delete();
            }

            // Reinitialise the form with a blank model
            $this->initRelation($this->model);

            $this->viewWidget->setFormValues([]);
            $this->viewModel = $this->relationModel;
        }

        return $this->relationRefresh();
    }

    /**
     * Add an existing related model to the primary model
     */
    public function onRelationManageAdd()
    {
        /*
         * The records are picked from the manage list, so the manage list is what decides
         * which records may be added. Build it whatever mode the browser posted.
         */
        $this->forceManageMode = 'list';
        $this->beforeAjax();
        $this->abortIfReadOnly();

        $recordId = post('record_id');
        $sessionKey = $this->deferredBinding ? $this->relationGetSessionKey() : null;

        /*
         * Add
         */
        if ($this->viewMode === 'multi') {
            $checkedIds = $recordId ? [$recordId] : post('checked');

            if (is_array($checkedIds)) {
                /*
                 * Remove existing relations from the array
                 */
                $existingIds = $this->findExistingRelationIds($checkedIds);
                $checkedIds = array_diff($checkedIds, $existingIds);

                foreach ($this->relationFindAddableModels($checkedIds) as $model) {
                    $this->relationObject->add($model, $sessionKey);
                }
            }
        }
        /*
         * Link
         */
        elseif ($this->viewMode === 'single') {
            if ($recordId && ($model = $this->relationFindAddableModels([$recordId])->first())) {
                if ($this->relationType === 'hasOne') {
                    // Unassign previous relation if one is already assigned
                    $relation = $this->relationObject->getParent()->{$this->relationName} ?? null;

                    if ($relation) {
                        $this->relationObject->remove($relation, $sessionKey);
                    }
                }

                $this->relationObject->add($model, $sessionKey);
                $this->viewWidget->setFormValues($model->attributes);

                /*
                 * Belongs to relations won't save when using add() so
                 * it should occur if the conditions are right.
                 */
                if (!$this->deferredBinding && $this->relationType === 'belongsTo') {
                    $parentModel = $this->relationObject->getParent();
                    if ($parentModel->exists) {
                        $parentModel->save();
                    }
                }
            }
        }

        return $this->relationRefresh();
    }

    /**
     * Remove an existing related model from the primary model
     */
    public function onRelationManageRemove()
    {
        $this->beforeAjax();
        $this->abortIfReadOnly();

        $recordId = post('record_id');
        $sessionKey = $this->deferredBinding ? $this->relationGetSessionKey() : null;

        /*
         * Remove
         */
        if ($this->viewMode === 'multi') {
            $checkedIds = $recordId ? [$recordId] : post('checked');

            if (is_array($checkedIds)) {
                foreach ($this->relationFindModels($checkedIds) as $model) {
                    $this->relationObject->remove($model, $sessionKey);
                }
            }
        }
        /*
         * Unlink
         */
        elseif ($this->viewMode === 'single') {
            if ($this->relationType === 'belongsTo') {
                $this->relationObject->dissociate();
                $this->relationObject->getParent()->save();

                // If the relation manager isn't using deferred binding, reinitialise the form with a blank model
                if (is_null($sessionKey)) {
                    $this->model->refresh();
                    $this->initRelation($this->model);
                }
            }
            elseif ($this->relationType === 'hasOne' || $this->relationType === 'morphOne') {
                if ($obj = $this->relationFindModel($recordId)) {
                    $this->relationObject->remove($obj, $sessionKey);
                }
                elseif ($this->viewModel->exists) {
                    $this->relationObject->remove($this->viewModel, $sessionKey);
                }
            }

            // Reinitialise the form with a blank model
            $this->initRelation($this->model);

            $this->viewWidget->setFormValues([]);
            $this->viewModel = $this->relationModel;
        }

        return $this->relationRefresh();
    }

    /**
     * Add multiple items using a single pivot form.
     */
    public function onRelationManageAddPivot()
    {
        return $this->onRelationManagePivotForm();
    }

    public function onRelationManagePivotForm()
    {
        $this->beforeAjax();

        $this->vars['foreignId'] = $this->foreignId ?: post('checked');

        return $this->relationMakePartial('pivot_form');
    }

    public function onRelationManagePivotCreate()
    {
        $this->beforeAjax();
        $this->abortIfReadOnly();

        /*
         * If the pivot model fails for some reason, abort the sync
         */
        Db::transaction(function () {
            /*
             * Add the checked IDs to the pivot table
             */
            $foreignIds = (array) $this->foreignId;
            $saveData = $this->pivotWidget->getSaveData();
            $foreignModels = $this->relationFindAddableModels($foreignIds);
            $this->relationObject->syncWithPivotValues($foreignModels, $saveData['pivot'] ?? [], false);

            /*
             * Save data to models
             */
            $foreignKeyName = $this->relationModel->getQualifiedKeyName();
            $hydratedModels = $this->relationObject->whereIn($foreignKeyName, $foreignIds)->get();

            foreach ($hydratedModels as $hydratedModel) {
                $modelsToSave = $this->prepareModelsToSave($hydratedModel, $saveData);
                foreach ($modelsToSave as $modelToSave) {
                    $modelToSave->save(null, $this->pivotWidget->getSessionKey());
                }
            }
        });

        return ['#'.$this->relationGetId('view') => $this->relationRenderView()];
    }

    public function onRelationManagePivotUpdate()
    {
        $this->beforeAjax();
        $this->abortIfReadOnly();

        $hydratedModel = $this->pivotWidget->model;
        $saveData = $this->pivotWidget->getSaveData();

        /*
         * If any of the models fail to save, abort the whole update
         */
        Db::transaction(function () use ($hydratedModel, $saveData) {
            $modelsToSave = $this->prepareModelsToSave($hydratedModel, $saveData);
            foreach ($modelsToSave as $modelToSave) {
                $modelToSave->save(null, $this->pivotWidget->getSessionKey());
            }
        });

        return ['#'.$this->relationGetId('view') => $this->relationRenderView()];
    }

    //
    // Overrides
    //

    /**
     * Provides an opportunity to manipulate the field configuration.
     * @param object $config
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendConfig($config, $field, $model)
    {
    }

    /**
     * Provides an opportunity to manipulate the view widget.
     * @param Backend\Classes\WidgetBase $widget
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendViewWidget($widget, $field, $model)
    {
    }

    /**
     * Provides an opportunity to manipulate the manage widget.
     * @param Backend\Classes\WidgetBase $widget
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendManageWidget($widget, $field, $model)
    {
    }

    /**
     * Provides an opportunity to manipulate the pivot widget.
     * @param Backend\Classes\WidgetBase $widget
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendPivotWidget($widget, $field, $model)
    {
    }

    /**
     * Provides an opportunity to manipulate the manage filter widget.
     * @param \Backend\Widgets\Filter $widget
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendManageFilterWidget($widget, $field, $model)
    {
    }

    /**
     * Provides an opportunity to manipulate the view filter widget.
     * @param \Backend\Widgets\Filter $widget
     * @param string $field
     * @param \Winter\Storm\Database\Model $model
     */
    public function relationExtendViewFilterWidget($widget, $field, $model)
    {
    }

    /**
     * The view widget is often refreshed when the manage widget makes a change,
     * you can use this method to inject additional containers when this process
     * occurs. Return an array with the extra values to send to the browser, eg:
     *
     * return ['#myCounter' => 'Total records: 6'];
     *
     * @param string $field
     * @return array
     */
    public function relationExtendRefreshResults($field)
    {
    }

    //
    // Helpers
    //

    /**
     * Returns a query constrained to the records the relation manager is currently showing:
     * the relation's own records, or - while deferred - the records bound to the active
     * session key. Mirrors the constraints applied to the view list widget.
     */
    protected function relationScopedQuery()
    {
        $query = $this->model->{$this->relationName}();

        if ($this->deferredBinding) {
            return $query->withDeferred($this->relationGetSessionKey());
        }

        return $query;
    }

    /**
     * Finds a single record within the relation by its key, returning null when the key does
     * not belong to the relation.
     *
     * Handlers that operate on an existing related record must resolve it through here: the
     * key arrives from the request, so looking it up on the related model directly lets any
     * record of that class be addressed. Handlers whose purpose is to attach a record that is
     * not related yet (add / link / pivot create) cannot use the relation as their scope, and
     * use relationFindAddableModels() instead.
     */
    protected function relationFindModel($recordId)
    {
        if (!$recordId) {
            return null;
        }

        return $this->relationScopedQuery()->find($recordId);
    }

    /**
     * Finds the records within the relation matching the supplied keys, dropping any key that
     * does not belong to the relation.
     * @see static::relationFindModel()
     */
    protected function relationFindModels(array $recordIds)
    {
        if (!count($recordIds)) {
            return $this->relationModel->newCollection();
        }

        return $this->relationScopedQuery()
            ->whereIn($this->relationModel->getQualifiedKeyName(), $recordIds)
            ->get();
    }

    /**
     * Finds the records that may be added to the relation from the supplied keys, dropping any
     * key the relation manager does not offer.
     *
     * Attaching has to reach outside the relation - that is its purpose - so the relation
     * cannot be its scope. The manage list is: `manage[conditions]`, `manage[scope]` (which
     * receives the parent) and `relationExtendManageWidget()` narrow it, so resolving through
     * it makes what the relation manager accepts the same as what it offers.
     *
     * Keys are validated against the list query, then loaded from the related model, since the
     * list query selects the extra columns its display needs.
     */
    protected function relationFindAddableModels(array $recordIds)
    {
        $keyName = $this->relationModel->getQualifiedKeyName();

        $addableIds = $this->manageWidget
            ->prepareQuery()
            ->whereIn($keyName, $recordIds)
            ->get()
            ->modelKeys();

        return $this->relationModel->whereIn($keyName, $addableIds)->get();
    }

    /**
     * Returns the existing record IDs for the relation.
     */
    protected function findExistingRelationIds($checkIds = null)
    {
        $foreignKeyName = $this->relationModel->getQualifiedKeyName();

        $results = $this->relationObject
            ->getBaseQuery()
            ->select($foreignKeyName);

        if ($checkIds !== null && is_array($checkIds) && count($checkIds)) {
            $results = $results->whereIn($foreignKeyName, $checkIds);
        }

        return $results->lists($foreignKeyName);
    }

    /**
     * Determine the default buttons based on the model relationship type.
     * @return array|null
     */
    protected function evalToolbarButtons()
    {
        $buttons = $this->getConfig('view[toolbarButtons]');

        if (!is_array($buttons)) {
            if ($buttons === false) {
                return null;
            } elseif (is_string($buttons)) {
                $buttons = array_map('trim', explode('|', $buttons));
            } elseif ($this->manageMode === 'pivot') {
                $buttons = ['add', 'remove'];
            } else {
                switch ($this->relationType) {
                    case 'hasMany':
                    case 'morphMany':
                    case 'morphToMany':
                    case 'morphedByMany':
                    case 'belongsToMany':
                        $buttons = ['create', 'add', 'delete', 'remove'];
                        break;

                    case 'hasOne':
                    case 'morphOne':
                    case 'belongsTo':
                        $buttons = ['create', 'update', 'link', 'delete', 'unlink'];
                        break;
                }
            }
        }

        $buttonText = [];

        foreach ($buttons as $type => $text) {
            if (is_numeric($type) || !$text) {
                if (is_numeric($type) && $text) {
                    $type = $text;
                }

                switch ($type) {
                    case 'create':
                        $text = 'backend::lang.relation.create_name';
                        break;

                    case 'update':
                        $text = 'backend::lang.relation.update_name';
                        break;

                    case 'delete':
                        $text = 'backend::lang.relation.delete';
                        break;

                    case 'add':
                        $text = 'backend::lang.relation.add_name';
                        break;

                    case 'refresh':
                        $text = 'backend::lang.relation.refresh';
                        break;

                    case 'remove':
                        $text = 'backend::lang.relation.remove';
                        break;

                    case 'link':
                        $text = 'backend::lang.relation.link_name';
                        break;

                    case 'unlink':
                        $text = 'backend::lang.relation.unlink';
                        break;
                }
            }

            $buttonText[$type] = $text;
        }

        return $buttonText;
    }

    /**
     * Determine the view mode based on the model relationship type.
     * @return string
     */
    protected function evalViewMode()
    {
        if ($this->forceViewMode) {
            return $this->forceViewMode;
        }

        switch ($this->relationType) {
            case 'hasMany':
            case 'morphMany':
            case 'morphToMany':
            case 'morphedByMany':
            case 'belongsToMany':
                return 'multi';

            case 'hasOne':
            case 'morphOne':
            case 'belongsTo':
                return 'single';
        }
    }

    /**
     * Determine the management mode popup title.
     * @return string
     */
    protected function evalManageTitle()
    {
        $customTitle = $this->getConfig('manage[title]');

        if (is_string($customTitle)) {
            return $customTitle;
        }

        $customTitles = is_array($customTitle) ? $customTitle : [];

        switch ($this->manageMode) {
            case 'pivot':
                if (array_key_exists('pivot', $customTitles)) {
                    return $customTitles['pivot'];
                } elseif ($this->eventTarget === 'button-link') {
                    return 'backend::lang.relation.link_a_new';
                }

                return 'backend::lang.relation.add_a_new';
            case 'list':
                if (array_key_exists('list', $customTitles)) {
                    return $customTitles['list'];
                } elseif ($this->eventTarget === 'button-link') {
                    return 'backend::lang.relation.link_a_new';
                }

                return 'backend::lang.relation.add_a_new';
            case 'form':
                if (array_key_exists('form', $customTitles)) {
                    return $customTitles['form'];
                } elseif ($this->readOnly) {
                    return 'backend::lang.relation.preview_name';
                } elseif ($this->manageId) {
                    return 'backend::lang.relation.update_name';
                }

                return 'backend::lang.relation.create_name';
        }
    }

    /**
     * Determine the management mode based on the relation type and settings.
     * @return string
     */
    protected function evalManageMode()
    {
        /*
         * A handler forces a mode because it can only operate in that mode; the posted mode is
         * supplied by the browser and must not be able to override it.
         */
        if ($this->forceManageMode) {
            return $this->forceManageMode;
        }

        if ($mode = post(self::PARAM_MODE)) {
            return $mode;
        }

        switch ($this->eventTarget) {
            case 'button-create':
            case 'button-update':
                return 'form';

            case 'button-link':
                return 'list';
        }

        switch ($this->relationType) {
            case 'belongsTo':
                return 'list';

            case 'morphToMany':
            case 'morphedByMany':
            case 'belongsToMany':
                if (isset($this->config->pivot)) {
                    return 'pivot';
                }
                elseif ($this->eventTarget === 'list') {
                    return 'form';
                }
                else {
                    return 'list';
                }

            case 'hasOne':
            case 'morphOne':
            case 'hasMany':
            case 'morphMany':
                if ($this->eventTarget === 'button-add') {
                    return 'list';
                }

                return 'form';
        }
    }

    /**
     * Determine supplied form context.
     */
    protected function evalFormContext($mode = 'manage', $exists = false)
    {
        $config = $this->config->{$mode} ?? [];

        if (($context = array_get($config, 'context')) && is_array($context)) {
            $context = $exists
                ? array_get($context, 'update')
                : array_get($context, 'create');
        }

        if (!$context) {
            $context = $exists ? 'update' : 'create';
        }

        return $context;
    }

    /**
     * Apply extra configuration
     */
    protected function applyExtraConfig($config, $field = null)
    {
        if (!$field) {
            $field = $this->field;
        }

        if (!$config || !isset($this->originalConfig->{$field})) {
            return;
        }

        if (
            !is_array($config) &&
            (!$config = @json_decode(@base64_decode($config), true))
        ) {
            return;
        }

        /*
         * The extra configuration round trips through the browser, which returns it with every
         * relation AJAX request, so it cannot decide whether the relation is writable in either
         * direction. readOnly is taken from the relation configuration alone, by initRelation(),
         * and enforced server side by abortIfReadOnly(); a readOnly passed to relationRender()
         * styles that one render and is not remembered.
         */
        $parsedConfig = [];
        $parsedConfig['view'] = array_only($config, ['recordUrl', 'recordOnClick']);

        $this->originalConfig->{$field} = array_replace_recursive(
            $this->originalConfig->{$field},
            $parsedConfig
        );
    }

    /**
     * Returns the configuration for a mode (view, manage, pivot) for an
     * expected type (list, form). Uses fallback configuration.
     */
    protected function makeConfigForMode($mode = 'view', $type = 'list', $throwException = true)
    {
        $config = null;

        /*
         * Look for $this->config->view['list']
         */
        if (
            isset($this->config->{$mode}) &&
            array_key_exists($type, $this->config->{$mode})
        ) {
            $config = $this->config->{$mode}[$type];
        }
        /*
         * Look for $this->config->list
         */
        elseif (isset($this->config->{$type})) {
            $config = $this->config->{$type};
        }

        /*
         * Apply substitutes:
         *
         * - view.list => manage.list
         */
        if (!$config) {
            if ($mode === 'manage' && $type === 'list') {
                return $this->makeConfigForMode('view', $type);
            }

            if ($throwException) {
                throw new ApplicationException('Missing configuration for '.$mode.'.'.$type.' in RelationController definition '.$this->field);
            }

            return false;
        }

        return $this->makeConfig($config);
    }

    /**
     * Returns the manage widget used by this behavior.
     *
     * @return \Backend\Classes\WidgetBase
     */
    public function relationGetManageWidget()
    {
        return $this->manageWidget;
    }

    /**
     * Returns the view widget used by this behavior.
     *
     * @return \Backend\Classes\WidgetBase
     */
    public function relationGetViewWidget()
    {
        return $this->viewWidget;
    }
}
