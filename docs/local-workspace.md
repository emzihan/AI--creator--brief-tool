# Local multi-brief workspace

Sprint 5 adds `creator-brief.workspace`, a version 1 localStorage envelope. Each record wraps the existing version 3 brief with a stable UUID, management display name, creation/modification timestamps, safe workflow stage, and revision. Browser URLs identify the active record; the root URL always opens Landing. Neither transient editor state nor PDF URLs are persisted.

## Saving and concurrency

All workspace writes use one Web Lock and an atomic envelope replacement. Saving checks the record revision under the lock. Saves queue in action order; navigation waits for them to finish. Content changes update modified time; viewing and stage changes do not. Browsers without Web Locks use a recoverable read-only error instead of risking conflicting writes. HTTPS or localhost is required.

Storage events pause writes when another tab modifies the workspace. Reload is explicit: users should copy unsaved text before reloading. There is no automatic live merging. Quota failures retain the last saved envelope and show an actionable error; the current in-memory brief can be retried.

## Empty records

New Brief creates an independent in-memory UUID and empty form. No record is saved until a product input, image, or generated content is meaningful. Abandoning an untouched form does not add a row. Deleting all text from an already-saved record does not silently delete the record.

## Migration and recovery

On first load, the legacy single-draft snapshot is parsed with the existing migrations and validator. A meaningful valid brief becomes one record. The workspace is written and read back before being accepted. Reopening an existing workspace never reimports the legacy snapshot, including after every record is deleted. The legacy snapshot is retained unchanged as a recovery source; invalid legacy or workspace data is never overwritten automatically. Retry Restore retries migration after storage availability or source-data repair.

## Images

The existing IndexedDB `creator-brief/images` store and image IDs remain valid. Blobs are immutable. Duplicates share an image reference; replacements receive a new ID. Deletion removes a blob only when no remaining record or retained legacy snapshot refers to it, while holding the workspace lock. Unreadable legacy recovery data prevents cleanup. Image replacement does not eagerly garbage-collect old blobs. Failed cleanup leaves an orphan safely; a future explicit garbage collector can reclaim it. No speculative clearing of IndexedDB is performed.

## Isolation

Each active workflow is keyed by brief ID. Leaving it cancels generation/regeneration, invalidates pending image writes, and releases preview PDF resources. Editor text and reference-link edits stay local until Save. Switching briefs, opening My Briefs, or creating a new brief asks before discarding dirty editor fields. Duplicate copies committed data only and keeps the Product Name unchanged. List names with `(Copy)` never enter the PDF product title.

Browser storage is not a backup and is not synchronized across devices. Clearing browser data can remove this workspace.
