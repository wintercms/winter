<script type="text/template" data-control="upload-conflict-template">
    <div class="modal-header">
        <button type="button" class="close" data-dismiss="popup">&times;</button>
        <h4 class="modal-title"><?= e(trans('backend::lang.media.upload_conflict_title')) ?></h4>
    </div>
    <div class="modal-body">
        <p><?= e(trans('backend::lang.media.upload_conflict_message')) ?></p>
        <ul data-control="conflict-list" style="max-height: 200px; overflow-y: auto"></ul>
        <p class="help-block"><?= e(trans('backend::lang.media.upload_conflict_help')) ?></p>
    </div>
    <div class="modal-footer">
        <button type="button" class="btn btn-primary" data-resolution="keep">
            <?= e(trans('backend::lang.media.upload_keep_both')) ?>
        </button>
        <button type="button" class="btn btn-danger" data-resolution="replace">
            <?= e(trans('backend::lang.media.upload_replace')) ?>
        </button>
        <button type="button" class="btn btn-default" data-dismiss="popup">
            <?= e(trans('backend::lang.form.cancel')) ?>
        </button>
    </div>
</script>
