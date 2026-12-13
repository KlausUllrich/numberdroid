import { createLibraryUiState, librarySetProject, libraryInventory, libraryProposedAdditions, libraryReviewGroups, libraryAssetPin, findLibraryItem, libraryRouteKey, libraryNavigate, libraryBack } from './library-state.js';
import { createRoomSurfaceTools } from './room-surface-editor.js';
import { createRoomEditorDraft, roomEditorSavedMatches } from './room-editor-draft.js';
import { renderLibraryNavigation, renderLibraryCard, renderLibraryHistory } from './library-view.js';
import { renderRoomsCollection, renderRoomTemplateDetail } from './rooms-navigation-view.js';
import { renderLibraryDetail, createLibraryPreviewDocument } from './library-detail-view.js';
import { createReviewController } from './review-controller.js';
import { renderActivityRows } from './activity-view.js';
import { createAnimationEditorController } from './animation-editor-controller.js';
import { createAnimationCutController } from './animation-cut-controller.js';
import { renderAnimationCard } from './animation-library-view.js';
import { createAnimationReviewController } from './animation-review-view.js';
import { resolveAssetSpatialGeometry, transformAssetSpatialGeometry, shapeIntersectsRect, classifyBlockingPair } from './asset-spatial-geometry.js';
import { createAssetEditorController } from './asset-editor-controller.js';
import { createSourceLibraryController } from './source-library-controller.js';
import { createAssemblyEditorController } from './assembly-editor-controller.js';
import { renderAssemblyCard } from './assembly-library-view.js';
import { createAssemblyReviewController } from './assembly-review-view.js';
import { cutterGridInfo, cutterSnapCoordinate, cutterDragRectangle, cutterEditIssues, cutterHistoryPush, cutterHistoryStep, cutterDefinitionChanged } from './cutter-editor-state.js';
import { renderCutterEditor, syncCutterCanvas, syncCutterActions, cutterActionState, cutterOutputCard, cutterOutputName } from './cutter-editor-view.js';
import {
  createSourcesUiState,
  cutterOutputPresentation,
  filterImageWorkbench,
  filterSourceImages,
  imageWorkbenchEntries,
  savedOutputConsumers,
  sourceReviewCounts,
  sourceStatusPresentation,
  workbenchStatusPresentation,
} from './sources-navigation-state.js';
import { roomAssetPinKey, roomPinnedAssetsContext, roomPinnedAssetsKey, roomPinnedAssetsPath, normalizeRoomPinnedAssets } from './room-pinned-assets-state.js';
import {
  normalizeProcessingAdoptionProjection,
  processingAdoptionPresentation,
  processingAdoptionPreviewPath,
  processingAdoptionSelectionOwned,
  unavailableProcessingAdoptionProjection,
} from './a1-7-state.js';
import {
  BACKUP_CANDIDATE_STATUS,
  backupAllowedActions,
  backupHealthPresentation,
  backupOperationPresentation,
  currentBackupOperation,
  normalizeAcceptedBackupOperation,
  normalizeBackupOverview,
  unavailableBackupOverview,
} from './o1b-backups-state.js';
import {
  detectStudioUiMode,
  remoteReadOnlyAgentAccess,
} from './remote-ui-mode.js';
import {
  assertRoomPreviewSceneBinding,
  createRoomPreviewBinding,
  createRoomPreviewUiState,
  mapRoomPreviewViewport,
  roomPreviewTopDownDrawOrder,
  transitionRoomPreviewUiState,
  validateRoomPreviewResource,
} from './room-preview-state.js';

const visualFixture = new URLSearchParams(location.search).get('visualFixture');
const MAX_ATLAS_JOB_ATTEMPTS = 3;
const visualEvidenceErrors = [];
if (visualFixture) {
  document.documentElement.dataset.visualEvidenceReady = 'false';
  window.addEventListener('error', (event) => {
    visualEvidenceErrors.push(event.message || 'window error');
    document.documentElement.dataset.visualErrorCount = String(visualEvidenceErrors.length);
  });
  window.addEventListener('unhandledrejection', (event) => {
    visualEvidenceErrors.push(event.reason?.message || 'unhandled rejection');
    document.documentElement.dataset.visualErrorCount = String(visualEvidenceErrors.length);
  });
}

const state = {
  uiMode: 'unknown',
  projects: [],
  project: null,
  activity: [],
  agentAccess: null,
  agentAccessCsrf: null,
  pendingAgentAccess: null,
  hostBindingSupport: 'SQLITE_REQUIRED',
  assemblyAuthoringSupport: 'UNAVAILABLE',
  clipAuthoringSupport: 'UNAVAILABLE',
  reviewAuthoringSupport: 'UNAVAILABLE',
  activityUi: { eventId: null, context: null },
  hostBindings: [],
  pendingHosts: [],
  mcpLauncherConfig: null,
  showMcpLauncherConfig: false,
  labResult: null,
  sourceMutationPending: false,
  sourceIntakes: [],
  sourceDraft: null,
  resumingIntakeId: null,
  sourceOperationKeys: new Map(),
  sourceFileChooserActive: false,
  sourcesUi: createSourcesUiState(),
  cutter: null,
  cutterClosedContext: null,
  cutterJob: null,
  cutterJobEvents: [],
  cutterScroll: null,
  cutterScrollResetPending: false,
  cutterDomDraft: null,
  cutterDeferredRender: false,
  cutterPending: false,
  assetMutationPending: false,
  assetOperationKeys: new Map(),
  assetUi: {
    search: '',
    kind: 'all',
    lifecycle: 'all',
    findingSeverity: 'all',
    selectedProposalId: null,
    selectedAssetId: null,
    decisionDrafts: {},
    decisionContext: null,
    dirty: false,
    conflict: null,
    domState: null,
    previewRotations: {},
  },
  roomMutationPending: false,
  roomOperationKeys: new Map(),
  roomNavigation: createRoomNavigationState(),
  roomUi: {
    view: 'editor',
    pinnedAssets: { key: null, status: 'idle', assets: [] },
    editorDomState: null,
    preview: createRoomPreviewUiState(),
    previewRequestId: 0,
    previewAbortController: null,
    previewSelectedEntityId: null,
    activeTool: 'SELECT',
    dockPanel: 'properties',
    lastShapeEdit: null,
    shapeDraft: null,
    shapeConflict: null,
    selectedRoomVariantId: null,
    selectedPlacementId: null,
    selectedConnectorId: null,
    selectedFinding: null,
    selectedPaletteAssetId: null,
    selectedPaletteAssetPin: null,
    previewAssetId: null,
    selectedProposalId: null,
    paletteSearch: '',
    zoom: 'fit',
    zoomPercent: 100,
    canvasPan: null,
    placementRotation: 0,
    placementHover: null,
    placementGesture: null,
    pendingPlacementAdd: null,
    suppressCanvasClick: false,
    layers: { STRUCTURAL_SURFACE: true, SET_DRESSING: true, CONNECTORS: true },
    decisionDrafts: {},
    decisionContext: null,
    dirty: false,
    conflict: null,
    domState: null,
  },
  taskMutationPending: false,
  tasks: [],
  tasksAvailability: 'UNAVAILABLE',
  taskAdoption: null,
  taskUi: {
    view: 'list',
    selectedTaskId: null,
  },
  taskDomState: null,
  backupMutationPending: false,
  backupOperationKeys: new Map(),
  backupOverview: unavailableBackupOverview(),
  backupUi: {
    view: 'list',
    selectedBackupId: null,
    createDestinationId: null,
    restoreDestinationId: null,
  },
  backupDomState: null,
  workspace: location.hash.slice(1) || 'overview',
  refreshing: false,
};

let sourceIntakeFormCache = null;
let sourceIntakeFormContext = null;
let cutterJobPollController = {
  generation: 0,
  context: null,
  timer: null,
  inFlight: null,
  abortController: null,
};
let taskAdoptionLoadControllers = {
  passive: { generation: 0, context: null, abortController: null, timer: null },
  selection: { generation: 0, context: null, abortController: null, timer: null },
};
let taskSelectionGeneration = 0;
let backupLoadController = {
  generation: 0,
  abortController: null,
  timer: null,
};
let cutterDrag = null;
let roomEditorFocusGeneration = 0;

function resetSourceIntakeForm() {
  const file = sourceIntakeFormCache?.querySelector('[data-source-file]');
  if (file) file.value = '';
  sourceIntakeFormCache = null;
  sourceIntakeFormContext = null;
  state.sourceFileChooserActive = false;
}

function setSourceIntakeFormPending(form, pending) {
  if (!form) return;
  for (const control of form.querySelectorAll('input, select, textarea, button')) {
    if (pending) {
      if (!control.hasAttribute('data-source-pending-was-disabled')) {
        control.dataset.sourcePendingWasDisabled = String(control.disabled);
      }
      control.disabled = true;
    } else if (control.hasAttribute('data-source-pending-was-disabled')) {
      control.disabled = control.dataset.sourcePendingWasDisabled === 'true';
      delete control.dataset.sourcePendingWasDisabled;
    }
  }
}

function sourceOperationKey(operation, target = 'pending', projectId = state.project?.projectId ?? 'none') {
  const key = `${operation}:${projectId}:${target}`;
  if (!state.sourceOperationKeys.has(key)) {
    state.sourceOperationKeys.set(key, `${operation}.${crypto.randomUUID()}`);
  }
  return state.sourceOperationKeys.get(key);
}

function clearSourceOperationKey(operation, target = 'pending', projectId = state.project?.projectId ?? 'none') {
  state.sourceOperationKeys.delete(`${operation}:${projectId}:${target}`);
}

function assetOperationKey(operation, target, projectId = state.project?.projectId ?? 'none') {
  const key = `${operation}:${projectId}:${target}`;
  if (!state.assetOperationKeys.has(key)) {
    state.assetOperationKeys.set(key, `${operation}.${crypto.randomUUID()}`);
  }
  return state.assetOperationKeys.get(key);
}

function clearAssetOperationKey(operation, target, projectId = state.project?.projectId ?? 'none') {
  state.assetOperationKeys.delete(`${operation}:${projectId}:${target}`);
}

function roomOperationKey(operation, target, projectId = state.project?.projectId ?? 'none') {
  const key = `${operation}:${projectId}:${target}`;
  if (!state.roomOperationKeys.has(key)) {
    state.roomOperationKeys.set(key, `${operation}.${crypto.randomUUID()}`);
  }
  return state.roomOperationKeys.get(key);
}

function clearRoomOperationKey(operation, target, projectId = state.project?.projectId ?? 'none') {
  state.roomOperationKeys.delete(`${operation}:${projectId}:${target}`);
}

function clearPendingRoomPlacementAdd({ clearOperationKey = true } = {}) {
  const pending = state.roomUi.pendingPlacementAdd;
  if (pending && clearOperationKey) clearRoomOperationKey('room-placement-add', pending.placementId, pending.projectId);
  state.roomUi.pendingPlacementAdd = null;
}

function backupOperationKey(kind, backupId = null, destinationId = null) {
  const target = `${kind}:${backupId ?? 'none'}:${destinationId ?? 'none'}`;
  if (!state.backupOperationKeys.has(target)) {
    state.backupOperationKeys.set(target, `backup.${kind.toLowerCase()}.${crypto.randomUUID()}`);
  }
  return state.backupOperationKeys.get(target);
}

function clearBackupOperationKey(kind, backupId = null, destinationId = null) {
  state.backupOperationKeys.delete(`${kind}:${backupId ?? 'none'}:${destinationId ?? 'none'}`);
}

const elements = Object.fromEntries(
  [
    'project-select', 'demo-button', 'refresh-button', 'workspace-nav', 'workspace-content',
    'workspace-eyebrow', 'project-name', 'project-description', 'project-status', 'revision-label',
    'connection-dot', 'connection-label', 'toast',
    'agent-access-select', 'agent-access-state', 'agent-access-panel', 'agent-access-close',
    'agent-access-details', 'agent-access-warnings', 'agent-access-retry',
    'agent-launcher-show', 'agent-binding-support', 'agent-pending-empty', 'agent-pending-list',
    'agent-binding-empty', 'agent-binding-list',
    'agent-launcher-panel', 'agent-launcher-config', 'agent-launcher-copy',
  ].map((id) => [id, document.getElementById(id)]),
);

function updateMutationControls() {
  const pending = state.cutterPending || state.sourceMutationPending || state.assetMutationPending
    || state.roomMutationPending || state.taskMutationPending || state.backupMutationPending;
  elements['project-select'].disabled = pending;
  elements['refresh-button'].disabled = pending || state.refreshing;
  elements['demo-button'].disabled = pending || state.uiMode === 'remote';
  elements['agent-access-select'].disabled = pending || !state.project || !state.agentAccess
    || state.agentAccess.state === 'REQUESTING' || state.uiMode === 'remote';
  elements['agent-access-state'].disabled = pending || !state.project || !state.agentAccess
    || state.uiMode === 'remote';
  elements['agent-access-panel'].inert = pending;
  for (const control of elements['workspace-content'].querySelectorAll('[data-task-control], [data-task-form] input, [data-task-form] textarea, [data-task-form] button, [data-task-review-disposition], [data-task-review-reason], [data-task-feedback-summary]')) {
    if (state.taskMutationPending) {
      if (!control.disabled) control.dataset.disabledByTaskPending = 'true';
      control.disabled = true;
    } else if (control.dataset.disabledByTaskPending === 'true') {
      control.disabled = false;
      delete control.dataset.disabledByTaskPending;
    }
  }
}

function setBackupMutationPending(pending) {
  state.backupMutationPending = pending;
  updateMutationControls();
  for (const control of elements['workspace-content'].querySelectorAll('[data-backup-control]')) {
    control.disabled = pending || control.dataset.backupAllowed === 'false';
  }
  const root = elements['workspace-content'].querySelector('[data-backup-workspace]');
  if (root) root.setAttribute('aria-busy', String(pending));
}

function setAssetMutationPending(pending) {
  state.assetMutationPending = pending;
  updateMutationControls();
  for (const control of elements['workspace-content'].querySelectorAll('[data-create-assembly], [data-library-action="create-assembly"]')) {
    control.disabled = !assemblyCanMutate();
  }
  for (const control of elements['workspace-content'].querySelectorAll(
    '[data-asset-filter], [data-proposal-select], [data-proposal-decision], '
      + '[data-proposal-apply], [data-asset-lifecycle], [data-proposal-disposition], '
      + '[data-proposal-reason]',
  )) control.disabled = pending;
}

function setRoomMutationPending(pending) {
  state.roomMutationPending = pending;
  updateMutationControls();
  const editorStatus = elements['workspace-content'].querySelector('.room-editor-status');
  if (pending && editorStatus) { editorStatus.textContent = roomMoveTools?.hasPending() ? roomMoveTools.getState().message : 'Saving…'; editorStatus.dataset.pending = 'true'; }
  for (const control of elements['workspace-content'].querySelectorAll('[data-room-control], [data-room-form] input, [data-room-form] select, [data-room-form] textarea, [data-room-form] button')) {
    if (pending) {
      if (!control.hasAttribute('data-room-pending-was-disabled')) control.dataset.roomPendingWasDisabled = String(control.disabled);
      control.disabled = true;
    } else if (control.hasAttribute('data-room-pending-was-disabled')) {
      control.disabled = control.dataset.roomPendingWasDisabled === 'true'; delete control.dataset.roomPendingWasDisabled;
    }
  }
  if (pending && roomMoveTools?.canInput()) {
    for (const control of elements['workspace-content'].querySelectorAll('[data-room-control="move-placement"], [data-room-control="rotate-placement"], [data-room-control="placement-select"], [data-room-control="zoom"], [data-room-zoom-slider]')) control.disabled = false;
    if (state.roomUi.activeTool === 'SELECT') for (const control of elements['workspace-content'].querySelectorAll('[data-room-control="cell"]')) control.disabled = false;
  }
  if (pending) for (const control of elements['workspace-content'].querySelectorAll('[data-room-control="zoom"], [data-room-zoom-slider]')) control.disabled = false;
  for (const preview of elements['workspace-content'].querySelectorAll('[data-room-view="preview"]')) {
    preview.disabled = pending || roomMoveTools.hasPending() || Boolean(state.roomUi.pendingPlacementAdd);
    preview.title = preview.disabled ? 'Save or discard Room changes first. Preview shows only the confirmed saved Room.' : 'Show the exact saved Room.';
  }
}

function setCutterPending(pending) {
  state.cutterPending = pending;
  updateMutationControls();
}

function setSourceMutationPending(pending) {
  state.sourceMutationPending = pending;
  updateMutationControls();
  const forms = new Set(elements['workspace-content'].querySelectorAll('[data-source-intake-form]'));
  if (sourceIntakeFormCache) forms.add(sourceIntakeFormCache);
  for (const form of forms) setSourceIntakeFormPending(form, pending);
  for (const cutter of elements['workspace-content'].querySelectorAll('[data-atlas-cutter]')) {
    cutter.inert = pending || state.cutterPending;
  }
  for (const control of elements['workspace-content'].querySelectorAll(
    '[data-resume-source-intake], [data-discard-source-intake], [data-source-review-propose], '
      + '[data-source-review-decision], [data-open-cutter], [data-close-cutter], [data-add-rectangle], '
      + '[data-save-atlas], [data-preview-atlas], [data-commit-atlas], [data-cancel-cutter-job], '
      + '[data-retry-cutter-job], [data-discard-cutter-job], [data-demo-action], [data-sources-tab], '
      + '[data-sources-attention], [data-sources-search], [data-source-import-toggle], [data-view-source]',
  )) control.disabled = pending;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: options.body ? { 'content-type': 'application/json', ...options.headers } : options.headers,
  });
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(body.error?.message || `Request failed: ${response.status}`);
    error.code = body.error?.code;
    error.status = response.status;
    throw error;
  }
  return body;
}

function cancelBackupLoad() {
  const generation = backupLoadController.generation + 1;
  if (backupLoadController.timer !== null) clearTimeout(backupLoadController.timer);
  backupLoadController.abortController?.abort();
  backupLoadController = { generation, abortController: null, timer: null };
}

function reconcileBackupUi() {
  const backups = state.backupOverview.backups;
  if (state.backupUi.selectedBackupId
      && !backups.some(({ backupId }) => backupId === state.backupUi.selectedBackupId)) {
    state.backupUi.selectedBackupId = null;
    state.backupUi.view = 'list';
  }
  const backupDestinationIds = new Set(
    state.backupOverview.backupDestinations.map(({ destinationId }) => destinationId),
  );
  if (!backupDestinationIds.has(state.backupUi.createDestinationId)) {
    state.backupUi.createDestinationId = state.backupOverview.backupDestinations[0]?.destinationId ?? null;
  }
  const restoreDestinationIds = new Set(
    state.backupOverview.restoreDestinations.map(({ destinationId }) => destinationId),
  );
  if (!restoreDestinationIds.has(state.backupUi.restoreDestinationId)) {
    state.backupUi.restoreDestinationId = state.backupOverview.restoreDestinations[0]?.destinationId ?? null;
  }
  if (!['READY', 'NO_BACKUPS'].includes(state.backupOverview.state)) {
    state.backupUi.view = 'list';
    state.backupUi.selectedBackupId = null;
  }
}

async function loadBackupOverview({ preserveContext = false } = {}) {
  cancelBackupLoad();
  const generation = backupLoadController.generation;
  const abortController = new AbortController();
  const timer = setTimeout(() => abortController.abort(), 5_000);
  backupLoadController = { generation, abortController, timer };
  const previous = JSON.stringify(state.backupOverview);
  let next;
  try {
    next = normalizeBackupOverview(await api('/api/backups', { signal: abortController.signal }));
  } catch (error) {
    if (abortController.signal.aborted || backupLoadController.generation !== generation) return false;
    next = unavailableBackupOverview(
      error.code === 'WORKSPACE_OPERATOR_REQUIRED' ? 'OPERATOR_LOCKED' : 'OPERATIONS_UNAVAILABLE',
    );
  } finally {
    if (backupLoadController.generation === generation) {
      clearTimeout(timer);
      backupLoadController = { generation, abortController: null, timer: null };
    }
  }
  if (backupLoadController.generation !== generation) return false;
  state.backupOverview = next;
  reconcileBackupUi();
  if (state.workspace === 'backups' && previous !== JSON.stringify(next)) {
    renderWorkspace({ preserveBackupContext: preserveContext });
  }
  return true;
}

function cancelTaskAdoptionLoad({ clearState = false, channel = 'all' } = {}) {
  const channels = channel === 'all' ? Object.keys(taskAdoptionLoadControllers) : [channel];
  for (const name of channels) {
    const controller = taskAdoptionLoadControllers[name];
    const generation = controller.generation + 1;
    if (controller.timer) clearTimeout(controller.timer);
    controller.abortController?.abort();
    taskAdoptionLoadControllers[name] = {
      generation,
      context: null,
      abortController: null,
      timer: null,
    };
  }
  if (clearState) state.taskAdoption = null;
}

async function requestTaskAdoptionProjection(projectId, taskId, { channel = 'passive', signal = null } = {}) {
  cancelTaskAdoptionLoad({ channel });
  const generation = taskAdoptionLoadControllers[channel].generation;
  const context = JSON.stringify([projectId, taskId]);
  const abortController = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    abortController.abort();
  }, 5_000);
  taskAdoptionLoadControllers[channel] = { generation, context, abortController, timer };
  const abortFromParent = () => abortController.abort();
  signal?.addEventListener('abort', abortFromParent, { once: true });
  if (signal?.aborted) abortFromParent();
  const path = `/api/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`
    + '/processing-result-adoptions';
  try {
    const value = await api(path, { signal: abortController.signal });
    if (abortController.signal.aborted
        || taskAdoptionLoadControllers[channel].generation !== generation
        || taskAdoptionLoadControllers[channel].context !== context) return null;
    return {
      projectId,
      taskId,
      projection: normalizeProcessingAdoptionProjection(value, projectId, taskId),
    };
  } catch (error) {
    if ((abortController.signal.aborted && !timedOut)
        || taskAdoptionLoadControllers[channel].generation !== generation
        || taskAdoptionLoadControllers[channel].context !== context) return null;
    return {
      projectId,
      taskId,
      projection: unavailableProcessingAdoptionProjection(projectId, taskId),
    };
  } finally {
    signal?.removeEventListener('abort', abortFromParent);
    if (taskAdoptionLoadControllers[channel].generation === generation
        && taskAdoptionLoadControllers[channel].context === context) {
      clearTimeout(timer);
      taskAdoptionLoadControllers[channel] = {
        generation,
        context: null,
        abortController: null,
        timer: null,
      };
    }
  }
}

function selectedTaskAdoptionProjection(projectId, taskId) {
  if (state.taskAdoption?.projectId === projectId && state.taskAdoption.taskId === taskId) {
    return state.taskAdoption.projection;
  }
  return unavailableProcessingAdoptionProjection(projectId, taskId);
}

function taskMayLoadProcessingAdoption(entry) {
  return entry?.task?.authority?.origin !== 'TRUSTED_SERVICE_CHILD'
    && entry.task.capabilities?.includes('asset.processing-result.adopt');
}

async function loadSelectedTaskAdoption({ preserveTaskContext = true } = {}) {
  const projectId = state.project?.projectId;
  const taskId = state.taskUi.view === 'detail' ? state.taskUi.selectedTaskId : null;
  const selected = state.tasks.find(({ task }) => task.taskId === taskId);
  if (!projectId || !taskId || !selected) {
    cancelTaskAdoptionLoad({ clearState: true });
    return false;
  }
  if (!taskMayLoadProcessingAdoption(selected)) {
    cancelTaskAdoptionLoad({ clearState: true });
    return true;
  }
  taskSelectionGeneration += 1;
  const result = await requestTaskAdoptionProjection(projectId, taskId);
  if (!result
      || state.project?.projectId !== projectId
      || state.taskUi.view !== 'detail'
      || state.taskUi.selectedTaskId !== taskId
      || !state.tasks.some(({ task }) => task.taskId === taskId)) return false;
  const previousFingerprint = state.workspace === 'tasks' ? workspaceRenderFingerprint() : null;
  state.taskAdoption = result;
  if (state.workspace === 'tasks' && previousFingerprint !== workspaceRenderFingerprint()) {
    renderWorkspace({ preserveTaskContext });
  }
  return true;
}

async function openTaskDetailWithAdoption(taskId) {
  const projectId = state.project?.projectId;
  const selected = state.tasks.find(({ task }) => task.taskId === taskId);
  if (!projectId || !selected) return false;
  taskSelectionGeneration += 1;
  const selectionGeneration = taskSelectionGeneration;
  cancelTaskAdoptionLoad({ channel: 'passive' });
  const mayLoadAdoption = taskMayLoadProcessingAdoption(selected);
  const result = mayLoadAdoption
    ? await requestTaskAdoptionProjection(projectId, taskId, { channel: 'selection' })
    : { projectId, taskId, projection: unavailableProcessingAdoptionProjection(projectId, taskId) };
  if (!result
      || selectionGeneration !== taskSelectionGeneration
      || state.project?.projectId !== projectId
      || state.workspace !== 'tasks'
      || !state.tasks.some(({ task }) => task.taskId === taskId)) return false;
  state.taskUi.selectedTaskId = taskId;
  state.taskUi.view = 'detail';
  state.taskAdoption = mayLoadAdoption ? result : null;
  state.taskDomState = null;
  renderWorkspace();
  return true;
}

async function sha256Hex(blob) {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => elements.toast.classList.remove('visible'), 2600);
}

const accessStateLabels = {
  OFF: 'OFF', REQUESTING: 'REQUESTING', ACTIVE_READ_ONLY: 'READ ONLY', ACTIVE_DRAFT: 'DRAFT',
  ACTIVE_EXECUTE: 'SCOPED', EXPIRED: 'EXPIRED', REVOKED: 'REVOKED', DENIED: 'DENIED',
  SERVICE_UNAVAILABLE: 'UNAVAILABLE',
};

function setAgentAccessPanel(open) {
  elements['agent-access-panel'].hidden = !open;
  elements['agent-access-state'].setAttribute('aria-expanded', String(open));
  const policyLabel = elements['agent-access-state'].dataset.policyLabel ?? 'OFF';
  const activeHostCount = Number(elements['agent-access-state'].dataset.activeHostCount ?? 0);
  elements['agent-access-state'].setAttribute(
    'aria-label',
    `Agent policy ${policyLabel}; ${activeHostCount} authorized active ${activeHostCount === 1 ? 'host' : 'hosts'}. ${open ? 'Close' : 'Open'} details.`,
  );
}

function renderAgentAccess() {
  const policy = state.agentAccess;
  const disabled = !state.project || !policy;
  const mutationPending = state.cutterPending || state.sourceMutationPending || state.assetMutationPending
    || state.roomMutationPending || state.taskMutationPending || state.backupMutationPending;
  elements['agent-access-select'].disabled = mutationPending || disabled
    || policy?.state === 'REQUESTING' || state.uiMode === 'remote';
  elements['agent-access-state'].disabled = mutationPending || disabled || state.uiMode === 'remote';
  elements['agent-access-panel'].inert = mutationPending;
  elements['agent-access-select'].value = policy?.mode ?? 'off';
  const policyLabel = accessStateLabels[policy?.state] ?? 'OFF';
  const activeHostCount = state.hostBindings.filter((binding) => binding.status === 'ACTIVE').length;
  const hostLabel = activeHostCount ? `${activeHostCount} HOST${activeHostCount === 1 ? '' : 'S'}` : 'NO HOST';
  elements['agent-access-state'].textContent = `${policyLabel} · ${hostLabel}`;
  elements['agent-access-state'].dataset.policyLabel = policyLabel;
  elements['agent-access-state'].dataset.activeHostCount = String(activeHostCount);
  setAgentAccessPanel(!elements['agent-access-panel'].hidden);
  elements['agent-access-state'].dataset.state = policy?.state ?? 'OFF';
  elements['agent-access-retry'].hidden = !state.pendingAgentAccess;
  const hasActivePolicy = Boolean(policy?.state?.startsWith('ACTIVE'));
  const canAuthorizeHost = hasActivePolicy;
  elements['agent-launcher-show'].disabled = state.hostBindingSupport !== 'AVAILABLE' || !state.mcpLauncherConfig;
  const bindingSupport = state.hostBindingSupport === 'AVAILABLE'
    ? (canAuthorizeHost
      ? 'Start the local host, then authorize its waiting verification code here.'
      : policy?.mode === 'propose_draft'
        ? 'Draft host authorization uses the active isolated Checkpoint 4 task branch.'
        : 'Choose an active Agent access mode before authorizing a waiting host.')
    : 'MCP connections require the SQLite Studio store.';
  if (elements['agent-binding-support'].textContent !== bindingSupport) {
    elements['agent-binding-support'].textContent = bindingSupport;
  }

  const details = [];
  if (policy) {
    details.push(
      ['Mode', policy.mode?.replaceAll('_', ' ')],
      ['Task', policy.taskId],
      ['Branch', policy.branchId || 'none'],
      ['Scopes', policy.scopes?.join(', ') || 'none'],
      ['Objects', policy.objectScopes?.map((scope) => `${scope.kind}:${scope.id}`).join(', ') || 'none'],
      ['Expires', policy.expiresAt || 'not set'],
      ['Budget', policy.budget?.remaining
        ? `${policy.budget.remaining.commands}/${policy.budget.limits.maxCommands} commands remain`
        : policy.budget?.status?.replaceAll('_', ' ').toLowerCase() || 'not available'],
      ['Running jobs', policy.runningJobs ?? 0],
    );
  }
  const detailNodes = [];
  for (const [label, value] of details) {
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = String(value ?? '—');
    detailNodes.push(term, description);
  }
  elements['agent-access-details'].replaceChildren(...detailNodes);

  const warnings = (policy?.warnings ?? []).map((entry) => {
    const item = document.createElement('li');
    item.dataset.severity = entry.severity;
    item.textContent = entry.message;
    return item;
  });
  elements['agent-access-warnings'].replaceChildren(...warnings);

  const pendingNodes = state.pendingHosts.map((pending) => {
    const item = document.createElement('li');
    const copy = document.createElement('span');
    const name = document.createElement('strong'); name.textContent = `${pending.label} · ${pending.verificationCode}`;
    const detail = document.createElement('small'); detail.textContent = `waiting · expires ${pending.expiresAt}`;
    copy.append(name, detail); item.append(copy);
    const approve = document.createElement('button');
    approve.type = 'button'; approve.textContent = 'Authorize';
    approve.dataset.approvePendingHost = pending.pendingHostId;
    approve.dataset.verificationCode = pending.verificationCode;
    approve.disabled = !canAuthorizeHost;
    item.append(approve);
    return item;
  });
  const pendingFingerprint = JSON.stringify(state.pendingHosts.map((pending) => [
    pending.pendingHostId, pending.label, pending.verificationCode, pending.expiresAt, canAuthorizeHost,
  ]));
  if (elements['agent-pending-list'].dataset.renderFingerprint !== pendingFingerprint) {
    elements['agent-pending-list'].replaceChildren(...pendingNodes);
    elements['agent-pending-list'].dataset.renderFingerprint = pendingFingerprint;
  }
  elements['agent-pending-empty'].hidden = pendingNodes.length > 0;

  const bindingNodes = state.hostBindings.map((binding) => {
    const item = document.createElement('li');
    const copy = document.createElement('span');
    const name = document.createElement('strong'); name.textContent = binding.actor?.id || 'Agent';
    const detail = document.createElement('small');
    detail.textContent = `${binding.status.toLowerCase()} · ${binding.taskId} · ${binding.bindingId}`;
    copy.append(name, detail); item.append(copy);
    if (binding.status === 'ACTIVE') {
      const revoke = document.createElement('button');
      revoke.type = 'button'; revoke.className = 'secondary'; revoke.textContent = 'Revoke';
      revoke.dataset.revokeBinding = binding.bindingId;
      item.append(revoke);
    }
    return item;
  });
  const bindingFingerprint = JSON.stringify(state.hostBindings.map((binding) => [
    binding.bindingId, binding.actor?.id, binding.status, binding.taskId, binding.revokedAt,
  ]));
  if (elements['agent-binding-list'].dataset.renderFingerprint !== bindingFingerprint) {
    elements['agent-binding-list'].replaceChildren(...bindingNodes);
    elements['agent-binding-list'].dataset.renderFingerprint = bindingFingerprint;
  }
  elements['agent-binding-empty'].hidden = bindingNodes.length > 0;
  elements['agent-launcher-panel'].hidden = !state.showMcpLauncherConfig || !state.mcpLauncherConfig;
  elements['agent-launcher-config'].textContent = state.mcpLauncherConfig
    ? JSON.stringify(state.mcpLauncherConfig, null, 2)
    : '';
}

const previewStateLabels = {
  PROCESSING: 'Preview processing', MISSING: 'Preview missing',
  UNSUPPORTED: 'Unsupported media', LOAD_FAILED: 'Preview failed',
};

function previewFallback(asset, requestedState) {
  const previewState = previewStateLabels[requestedState] ? requestedState : 'MISSING';
  const wrapper = document.createElement('div');
  wrapper.className = 'asset-preview fallback';
  wrapper.dataset.previewState = previewState;
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', `${asset.kind} preview: ${previewStateLabels[previewState]}`);
  const glyph = document.createElement('span');
  glyph.className = 'preview-glyph'; glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = { surface: '▦', prop: '◆', item: '●' }[asset.kind] ?? '◇';
  const copy = document.createElement('span');
  const kind = document.createElement('small'); kind.textContent = asset.kind;
  const status = document.createElement('strong'); status.textContent = previewStateLabels[previewState];
  copy.append(kind, status); wrapper.append(glyph, copy);
  return wrapper;
}

function assetPreview(asset, { onLoadReady = null, onLoadFailure = null } = {}) {
  const preview = asset.preview;
  if (preview?.state !== 'READY' || !preview.resourceUri) return previewFallback(asset, preview?.state);
  const figure = document.createElement('figure');
  figure.className = 'asset-preview ready';
  figure.dataset.previewState = 'LOADING';
  const image = document.createElement('img');
  image.alt = preview.alt || `${asset.name} preview`;
  image.loading = visualFixture ? 'eager' : 'lazy'; image.decoding = 'async';
  let settled = false;
  image.addEventListener('load', () => {
    if (settled) return; settled = true; figure.dataset.previewState = 'READY'; onLoadReady?.();
  }, { once: true });
  image.addEventListener('error', () => {
    if (settled) return; settled = true;
    figure.replaceWith(previewFallback(asset, 'LOAD_FAILED'));
    onLoadFailure?.();
  }, { once: true });
  image.src = preview.resourceUri;
  queueMicrotask(() => {
    if (settled || !image.complete) return;
    if (image.naturalWidth > 0) { settled = true; figure.dataset.previewState = 'READY'; onLoadReady?.(); }
    else { settled = true; figure.replaceWith(previewFallback(asset, 'LOAD_FAILED')); onLoadFailure?.(); }
  });
  figure.append(image);
  return figure;
}

function currentAssetLibrary(snapshot = state.project?.snapshot) {
  return snapshot?.assetLibrary ?? { assets: [], proposals: [] };
}

function currentAssemblyLibrary(snapshot = state.project?.snapshot) {
  return snapshot?.assemblyLibrary ?? { assets: [], proposals: [] };
}

function exactSelectedRoomPaletteAsset(snapshot = state.project?.snapshot) {
  if (!state.roomUi.selectedPaletteAssetId || !state.roomUi.selectedPaletteAssetPin) return null;
  const pin = state.roomUi.selectedPaletteAssetPin;
  return currentAssetLibrary(snapshot).assets.find((asset) => asset.assetId === pin.assetId
    && asset.assetVersion === pin.assetVersion && asset.metadataVersion === pin.metadataVersion) ?? null;
}

function exactPendingRoomPlacementAsset(snapshot = state.project?.snapshot) {
  const pending = state.roomUi.pendingPlacementAdd;
  if (!pending) return null;
  return currentAssetLibrary(snapshot).assets.find((asset) => asset.assetId === pending.assetId
    && asset.assetVersion === pending.assetVersion && asset.metadataVersion === pending.metadataVersion) ?? null;
}

function armRoomPaletteAsset(asset) {
  state.roomUi.selectedPaletteAssetId = asset.assetId;
  state.roomUi.selectedPaletteAssetPin = {
    assetId: asset.assetId,
    assetVersion: asset.assetVersion,
    metadataVersion: asset.metadataVersion,
  };
}

function clearRoomPaletteAsset() {
  state.roomUi.selectedPaletteAssetId = null;
  state.roomUi.selectedPaletteAssetPin = null;
}

function currentProjectSlices(snapshot = state.project?.snapshot) {
  const slices = [];
  for (const atlas of snapshot?.atlases ?? []) {
    for (const [index, slice] of (atlas.sliceHeads ?? []).entries()) {
      slices.push({ atlas, slice, ordinal: index + 1 });
    }
  }
  return slices;
}

function savedSliceLabel(slice, ordinal = null) {
  const name = slice?.rectangle?.name;
  return typeof name === 'string' && name.trim()
    ? name.trim() : ordinal ? `Slice ${ordinal}` : 'Pinned historical slice';
}

function sliceDisplay(binding) {
  const match = currentProjectSlices().find(({ slice }) => (
    slice.sliceId === binding?.sliceId && slice.version === binding?.sliceVersion
  ));
  return {
    ordinal: match?.ordinal ?? null,
    label: savedSliceLabel(match?.slice ?? binding, match?.ordinal),
    atlasName: match?.atlas.name ?? binding?.atlasId ?? 'Unknown atlas',
  };
}

function safeV2Preview(asset, options = {}) {
  const declared = asset?.preview;
  const digest = asset?.sliceBinding?.digest;
  const projectId = state.project?.projectId;
  const safeProjectPrefix = projectId
    ? `/api/projects/${encodeURIComponent(projectId)}/artifacts/sha256/`
    : null;
  if (declared?.state === 'READY' && typeof declared.resourceUri === 'string'
      && safeProjectPrefix && declared.resourceUri.startsWith(safeProjectPrefix)
      && /^[a-f0-9]{64}$/.test(declared.resourceUri.slice(safeProjectPrefix.length))) {
    return assetPreview({ ...asset, preview: declared }, options);
  }
  if (safeProjectPrefix && /^[a-f0-9]{64}$/.test(digest ?? '')
      && asset?.sliceBinding?.mediaType === 'image/png') {
    return assetPreview({
      ...asset,
      preview: {
        state: 'READY',
        resourceUri: `${safeProjectPrefix}${digest}`,
        alt: `${asset.name} pinned slice preview`,
      },
    }, options);
  }
  return previewFallback(asset, declared?.state ?? (
    asset?.sliceBinding?.mediaType && asset.sliceBinding.mediaType !== 'image/png' ? 'UNSUPPORTED' : 'MISSING'
  ));
}

function markUsefulPreviewUnavailable(wrapper) {
  wrapper.dataset.previewReady = 'false';
  wrapper.dataset.previewStatus = 'UNAVAILABLE';
  if (!wrapper.querySelector('.asset-preview-warning')) {
    const warning = document.createElement('p'); warning.className = 'asset-preview-warning';
    warning.textContent = 'The exact image preview could not be loaded. Reload the project before accepting or placing this asset; inspection and rejection remain available.';
    wrapper.append(warning);
  }
  const proposal = wrapper.closest('[data-proposal-item]');
  const disposition = proposal?.querySelector('[data-proposal-disposition]');
  const acceptOption = disposition?.querySelector('option[value="ACCEPTED"]');
  if (acceptOption) acceptOption.disabled = true;
  if (disposition?.value === 'ACCEPTED') {
    disposition.value = 'REJECTED';
    disposition.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const roomPreviewKey = wrapper.closest('.room-placement-preview') ? wrapper.dataset.previewKey : null;
  const selectedAsset = exactSelectedRoomPaletteAsset();
  if (selectedAsset && roomPreviewKey === `room:${selectedAsset.assetId}`) {
    const pendingRecovery = Boolean(state.roomUi.pendingPlacementAdd);
    clearRoomPaletteAsset(); state.roomUi.placementHover = null; state.roomUi.placementRotation = 0;
    const board = elements['workspace-content'].querySelector('[data-room-board]');
    board?.removeAttribute('data-asset-placement-editing');
    if (pendingRecovery && board) board.dataset.pendingPlacementRecovery = 'true';
    const selectedPalette = elements['workspace-content'].querySelector(`[data-room-control="palette-asset"][data-palette-asset-id="${CSS.escape(selectedAsset.assetId)}"]`);
    if (selectedPalette) selectedPalette.dataset.selected = 'false';
    const active = wrapper.closest('.room-placement-preview')?.querySelector('.room-placement-active');
    if (active) active.textContent = pendingRecovery
      ? 'Exact image failed to load; normal placement is disabled. Choose the original pending cell again to retry safely.'
      : 'Exact image failed to load; placement is disabled until you reload and choose the asset again.';
    updateRoomPlacementGhostDom();
    showToast(pendingRecovery
      ? 'Exact image failed to load. Normal placement was cancelled; choose the original cell again to resolve the pending placement safely.'
      : 'Exact image failed to load. Placement was cancelled safely.');
  }
}

function markUsefulPreviewReady(wrapper) {
  wrapper.dataset.previewReady = 'true';
  wrapper.dataset.previewStatus = 'READY';
  wrapper.querySelector('.asset-preview-warning')?.remove();
  const acceptOption = wrapper.closest('[data-proposal-item]')?.querySelector('[data-proposal-disposition] option[value="ACCEPTED"]');
  if (acceptOption) acceptOption.disabled = false;
}

function rotatedPreviewGeometry(span, rotation) {
  const quarterTurns = ((rotation % 360) + 360) % 360 / 90;
  const dimensions = quarterTurns % 2 === 0
    ? { width: span.width, height: span.height }
    : { width: span.height, height: span.width };
  const rect = ({ x, y, width, height }) => {
    if (quarterTurns === 1) return { x: span.height - y - height, y: x, width: height, height: width };
    if (quarterTurns === 2) return { x: span.width - x - width, y: span.height - y - height, width, height };
    if (quarterTurns === 3) return { x: y, y: span.width - x - width, width: height, height: width };
    return { x, y, width, height };
  };
  const point = ({ x, y }) => {
    if (quarterTurns === 1) return { x: span.height - 1 - y, y: x };
    if (quarterTurns === 2) return { x: span.width - 1 - x, y: span.height - 1 - y };
    if (quarterTurns === 3) return { x: y, y: span.width - 1 - x };
    return { x, y };
  };
  return { ...dimensions, rect, point };
}

function usefulAssetPreview(asset, { previewKey = asset.assetId ?? asset.itemId ?? asset.name, compact = false } = {}) {
  const metadata = asset.metadata ?? {};
  const span = metadata.spanTiles ?? { width: 1, height: 1 };
  const rotationPolicy = metadata.rotationPolicy ?? 'fixed';
  const allowedRotations = rotationPolicy === 'cardinal' ? [0, 90, 180, 270] : [0];
  const selectedRotation = allowedRotations.includes(state.assetUi.previewRotations[previewKey])
    ? state.assetUi.previewRotations[previewKey] : 0;
  const geometry = rotatedPreviewGeometry(span, selectedRotation);
  const wrapper = document.createElement('section'); wrapper.className = `useful-asset-preview${compact ? ' compact' : ''}`;
  wrapper.dataset.previewKey = previewKey;
  const stage = document.createElement('div'); stage.className = 'prop-preview-stage';
  stage.style.setProperty('--preview-columns', String(geometry.width)); stage.style.setProperty('--preview-rows', String(geometry.height));
  stage.style.aspectRatio = `${geometry.width} / ${geometry.height}`;
  const preview = safeV2Preview(asset, {
    onLoadReady: () => markUsefulPreviewReady(wrapper),
    onLoadFailure: () => markUsefulPreviewUnavailable(wrapper),
  });
  const canLoad = preview.classList.contains('ready');
  wrapper.dataset.previewReady = 'false';
  wrapper.dataset.previewStatus = canLoad ? 'LOADING' : 'UNAVAILABLE';
  preview.style.setProperty('--preview-rotation', `${selectedRotation}deg`);
  preview.style.setProperty('--preview-unrotated-width', `${(span.width / geometry.width) * 100}%`);
  preview.style.setProperty('--preview-unrotated-height', `${(span.height / geometry.height) * 100}%`);
  stage.append(preview);
  const grid = document.createElement('span'); grid.className = 'prop-preview-grid'; grid.setAttribute('aria-hidden', 'true'); stage.append(grid);
  const collision = metadata.collision;
  const rects = collision?.mode === 'bounds' && collision.bounds ? [collision.bounds]
    : collision?.mode === 'parts' ? collision.parts ?? [] : [];
  for (const authoredRect of rects) {
    const rect = geometry.rect(authoredRect);
    const overlay = document.createElement('span'); overlay.className = 'prop-collision-overlay';
    overlay.style.left = `${(rect.x / geometry.width) * 100}%`; overlay.style.top = `${(rect.y / geometry.height) * 100}%`;
    overlay.style.width = `${(rect.width / geometry.width) * 100}%`; overlay.style.height = `${(rect.height / geometry.height) * 100}%`; stage.append(overlay);
  }
  const anchor = geometry.point(metadata.anchor ?? { x: 0, y: 0 });
  const topLeft = document.createElement('span'); topLeft.className = 'prop-top-left-marker'; topLeft.textContent = '□';
  topLeft.setAttribute('aria-label', 'Placement top-left at 0, 0'); stage.append(topLeft);
  const marker = document.createElement('span'); marker.className = 'prop-anchor-marker'; marker.textContent = '+';
  marker.style.left = `${((anchor.x + 0.5) / geometry.width) * 100}%`; marker.style.top = `${((anchor.y + 0.5) / geometry.height) * 100}%`;
  marker.setAttribute('aria-label', `Anchor at ${anchor.x}, ${anchor.y} after ${selectedRotation} degree rotation`); stage.append(marker); wrapper.append(stage);
  const facts = document.createElement('ul'); facts.className = 'prop-preview-facts';
  const values = [
    `Occupies ${geometry.width} × ${geometry.height} cells at ${selectedRotation}°`,
    rotationPolicy === 'cardinal' ? 'Can be rotated in four directions' : 'Uses one fixed direction',
    metadata.navigation?.effect === 'blocked' || collision?.mode && collision.mode !== 'none' ? 'Blocks movement' : 'Can be crossed',
    ({ ground: 'Attaches to ground', wall: 'Attaches to a wall', ceiling: 'Attaches to a ceiling', free: 'Free placement' })[metadata.attachment] ?? 'Attachment has not been chosen',
    metadata.placement?.wallSafe === true ? 'May touch room boundaries'
      : metadata.placement?.wallSafe === false ? 'Keep away from room boundaries' : 'Boundary suitability has not been chosen',
    `Top-left is □ at 0,0; authored anchor is + at ${anchor.x},${anchor.y}`,
  ];
  for (const value of values) { const item = document.createElement('li'); item.textContent = value; facts.append(item); }
  wrapper.append(facts);
  if (allowedRotations.length > 1 && !compact) {
    const controls = document.createElement('div'); controls.className = 'prop-preview-rotations'; controls.setAttribute('aria-label', 'Preview rotation');
    for (const rotation of allowedRotations) {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary'; button.dataset.assetPreviewRotation = String(rotation); button.dataset.previewKey = previewKey;
      button.dataset.assetFocusKey = `preview-rotation-${previewKey}-${rotation}`;
      button.setAttribute('aria-pressed', String(rotation === selectedRotation));
      button.dataset.selected = String(rotation === selectedRotation); button.textContent = `${rotation}°`; controls.append(button);
    }
    wrapper.append(controls);
  }
  if (!canLoad) {
    const warning = document.createElement('p'); warning.className = 'asset-preview-warning';
    warning.textContent = 'The exact image preview is unavailable. Reload the project before accepting or placing this asset; inspection and rejection remain available.'; wrapper.append(warning);
  }
  return wrapper;
}

function compactValues(values, empty = 'none') {
  return Array.isArray(values) && values.length ? values.join(', ') : empty;
}

function placementSummary(metadata = {}) {
  const placement = metadata.placement ?? {};
  const confirmation = placement.confirmation ?? 'missing';
  const modes = compactValues(placement.modes);
  const wall = placement.wallSafe === null || placement.wallSafe === undefined
    ? 'wall safety missing'
    : placement.wallSafe ? 'wall-safe' : 'not wall-safe';
  return `${confirmation} · ${modes} · ${wall}`;
}

function connectivitySummary(metadata = {}) {
  const connectors = metadata.connectors ?? [];
  if (!connectors.length) return `none · ${metadata.continuityProfile ?? 'no profile'}`;
  return `${connectors.map(({ edge }) => edge).join(', ')} · ${metadata.continuityProfile ?? 'profile missing'}`;
}

function collisionSummary(metadata = {}) {
  const collision = metadata.collision;
  if (!collision) return 'missing';
  if (collision.mode === 'parts') return `${collision.parts?.length ?? 0} bounded parts`;
  return collision.mode;
}

function findingSummary(findings = []) {
  const counts = { ERROR: 0, WARNING: 0, INFO: 0 };
  for (const finding of findings) counts[finding.severity] = (counts[finding.severity] ?? 0) + 1;
  return findings.length
    ? `${counts.ERROR} errors · ${counts.WARNING} warnings · ${counts.INFO} info`
    : 'Clear';
}

function copyableCanonical(label, value, focusKey) {
  const wrapper = document.createElement('div'); wrapper.className = 'canonical-copy';
  const copy = document.createElement('span');
  const caption = document.createElement('small'); caption.textContent = label;
  const code = document.createElement('code'); code.textContent = value ?? '—';
  copy.append(caption, code); wrapper.append(copy);
  if (value) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'secondary'; button.textContent = 'Copy';
    button.dataset.copyCanonical = value; button.dataset.assetFocusKey = focusKey;
    button.setAttribute('aria-label', `Copy ${label} ${value}`);
    wrapper.append(button);
  }
  return wrapper;
}

function findingsList(findings = []) {
  const list = document.createElement('ul'); list.className = 'asset-findings';
  if (!findings.length) {
    const item = document.createElement('li'); item.className = 'clear'; item.textContent = 'No current findings.';
    list.append(item); return list;
  }
  for (const finding of findings) {
    const item = document.createElement('li'); item.dataset.severity = finding.severity;
    const heading = document.createElement('strong');
    heading.textContent = `${finding.severity} · ${finding.ruleId}`;
    const path = document.createElement('code'); path.textContent = finding.path;
    const explanation = document.createElement('span'); explanation.textContent = finding.explanation;
    const remediation = document.createElement('small'); remediation.textContent = finding.remediation;
    item.append(heading, path, explanation, remediation); list.append(item);
  }
  return list;
}

function captureAssetDomState() {
  if (state.workspace !== 'assets') return;
  if (libraryUi.projectId === state.project?.projectId) { captureLibraryDom(); return; }
  const active = document.activeElement?.closest?.('[data-asset-focus-key]');
  const scroll = {};
  for (const element of elements['workspace-content'].querySelectorAll('[data-asset-scroll]')) {
    scroll[element.dataset.assetScroll] = { left: element.scrollLeft, top: element.scrollTop };
  }
  state.assetUi.domState = {
    context: `${state.project?.projectId ?? 'none'}:${state.assetUi.selectedProposalId ?? 'none'}`,
    activeKey: active?.dataset.assetFocusKey ?? null,
    selectionStart: Number.isInteger(active?.selectionStart) ? active.selectionStart : null,
    selectionEnd: Number.isInteger(active?.selectionEnd) ? active.selectionEnd : null,
    scroll,
    page: { x: window.scrollX, y: window.scrollY },
  };
}

function restoreAssetDomState() {
  if (state.workspace === 'assets' && libraryUi.projectId === state.project?.projectId && !libraryHasEditor()) { libraryRestoreCurrent(); return; }
  const saved = state.assetUi.domState;
  if (!saved || saved.context !== `${state.project?.projectId ?? 'none'}:${state.assetUi.selectedProposalId ?? 'none'}`) return;
  for (const element of elements['workspace-content'].querySelectorAll('[data-asset-scroll]')) {
    const position = saved.scroll[element.dataset.assetScroll];
    if (!position) continue;
    element.scrollLeft = Math.max(0, Math.min(position.left, element.scrollWidth - element.clientWidth));
    element.scrollTop = Math.max(0, Math.min(position.top, element.scrollHeight - element.clientHeight));
  }
  const active = saved.activeKey
    ? [...elements['workspace-content'].querySelectorAll('[data-asset-focus-key]')]
      .find((candidate) => candidate.dataset.assetFocusKey === saved.activeKey)
    : null;
  active?.focus({ preventScroll: true });
  if (active && saved.selectionStart !== null && typeof active.setSelectionRange === 'function') {
    active.setSelectionRange(saved.selectionStart, saved.selectionEnd);
  }
  window.scrollTo(saved.page.x, saved.page.y);
}

function captureRoomDomState({ activeElement = document.activeElement, preserveActiveKey = false } = {}) {
  if (state.workspace !== 'rooms' || state.roomNavigation?.route !== 'editor') return;
  const active = activeElement?.closest?.('[data-room-focus-key], [data-room-control]');
  const scroll = {};
  for (const element of elements['workspace-content'].querySelectorAll('[data-room-scroll]')) {
    scroll[element.dataset.roomScroll] = { left: element.scrollLeft, top: element.scrollTop };
  }
  const context = `${state.project?.projectId ?? 'none'}:${state.roomUi.selectedRoomVariantId ?? 'none'}:${state.roomUi.selectedProposalId ?? 'none'}`;
  const retained = preserveActiveKey && state.roomUi.domState?.context === context
    ? state.roomUi.domState : null;
  state.roomUi.domState = {
    context,
    activeKey: active?.dataset.roomFocusKey ?? active?.dataset.roomControl ?? retained?.activeKey ?? null,
    selectionStart: Number.isInteger(active?.selectionStart) ? active.selectionStart : retained?.selectionStart ?? null,
    selectionEnd: Number.isInteger(active?.selectionEnd) ? active.selectionEnd : retained?.selectionEnd ?? null,
    scroll,
    page: { x: window.scrollX, y: window.scrollY },
  };
}

function restoreRoomDomState() {
  if (state.workspace !== 'rooms' || state.roomNavigation?.route !== 'editor') return;
  const saved = state.roomUi.domState;
  if (!saved || saved.context !== `${state.project?.projectId ?? 'none'}:${state.roomUi.selectedRoomVariantId ?? 'none'}:${state.roomUi.selectedProposalId ?? 'none'}`) return;
  for (const element of elements['workspace-content'].querySelectorAll('[data-room-scroll]')) {
    const position = saved.scroll[element.dataset.roomScroll]; if (!position) continue;
    element.scrollLeft = Math.max(0, Math.min(position.left, element.scrollWidth - element.clientWidth));
    element.scrollTop = Math.max(0, Math.min(position.top, element.scrollHeight - element.clientHeight));
  }
  const active = [...elements['workspace-content'].querySelectorAll('[data-room-focus-key], [data-room-control]')]
    .find((candidate) => (candidate.dataset.roomFocusKey ?? candidate.dataset.roomControl) === saved.activeKey);
  active?.focus({ preventScroll: true });
  if (active && saved.selectionStart !== null && typeof active.setSelectionRange === 'function') active.setSelectionRange(saved.selectionStart, saved.selectionEnd);
  window.scrollTo(saved.page.x, saved.page.y);
}

function textOffsetWithin(container, node, offset) {
  const range = document.createRange(); range.selectNodeContents(container); range.setEnd(node, offset);
  return range.cloneContents().textContent.length;
}

function captureTaskTextSelection(root) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount !== 1 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  const elementFor = (node) => node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  const startContainer = elementFor(range.startContainer)?.closest('[data-task-selection-key]');
  const endContainer = elementFor(range.endContainer)?.closest('[data-task-selection-key]');
  const container = startContainer === endContainer && startContainer ? startContainer : root;
  return {
    key: container.dataset.taskSelectionKey,
    start: textOffsetWithin(container, range.startContainer, range.startOffset),
    end: textOffsetWithin(container, range.endContainer, range.endOffset),
    text: range.toString(),
  };
}

function textPositionCandidates(container, offset) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const candidates = [];
  let remaining = offset; let node = walker.nextNode();
  while (node) {
    if (remaining >= 0 && remaining <= node.data.length) {
      candidates.push({ node, offset: remaining });
    }
    if (remaining < node.data.length) break;
    remaining -= node.data.length; node = walker.nextNode();
  }
  return candidates;
}

function restoreTaskTextSelection(root, saved) {
  if (!saved) return;
  const container = [...root.querySelectorAll('[data-task-selection-key]')]
    .find((candidate) => candidate.dataset.taskSelectionKey === saved.key)
    ?? (root.dataset.taskSelectionKey === saved.key ? root : null);
  if (!container) return;
  const starts = textPositionCandidates(container, saved.start).reverse();
  const ends = textPositionCandidates(container, saved.end);
  for (const start of starts) {
    for (const end of ends) {
      const range = document.createRange();
      try {
        range.setStart(start.node, start.offset); range.setEnd(end.node, end.offset);
      } catch {
        continue;
      }
      if (range.toString() !== saved.text) continue;
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      return;
    }
  }
}

function taskScrollElements(root) {
  return [
    ...(root.matches('[data-task-scroll]') ? [root] : []),
    ...root.querySelectorAll('[data-task-scroll]'),
  ];
}

function captureTaskDomState() {
  if (state.workspace !== 'tasks') return;
  const root = elements['workspace-content'].querySelector('[data-task-view="detail"][data-task-context]');
  if (!root) return;
  const active = document.activeElement?.closest?.('[data-task-focus-key]');
  const scroll = {};
  for (const element of taskScrollElements(root)) {
    scroll[element.dataset.taskScroll] = { left: element.scrollLeft, top: element.scrollTop };
  }
  const disclosures = {};
  for (const disclosure of root.querySelectorAll('details[data-task-disclosure-key]')) {
    disclosures[disclosure.dataset.taskDisclosureKey] = disclosure.open;
  }
  const review = root.querySelector('[data-task-review-context]');
  const reviewDrafts = {};
  for (const select of root.querySelectorAll('[data-task-review-disposition]')) {
    reviewDrafts[select.dataset.taskReviewDisposition] = select.value;
  }
  state.taskDomState = {
    context: root.dataset.taskContext,
    activeKey: active?.dataset.taskFocusKey ?? null,
    selectionStart: Number.isInteger(active?.selectionStart) ? active.selectionStart : null,
    selectionEnd: Number.isInteger(active?.selectionEnd) ? active.selectionEnd : null,
    scroll,
    disclosures,
    reviewContext: review?.dataset.taskReviewContext ?? 'none',
    reviewDrafts,
    feedbackSummary: root.querySelector('[data-task-feedback-summary]')?.value ?? '',
    reviewReasons: Object.fromEntries([...root.querySelectorAll('[data-task-review-reason]')].map((field) => [field.dataset.taskReviewReason, field.value])),
    textSelection: captureTaskTextSelection(root),
    page: { x: window.scrollX, y: window.scrollY },
  };
}

function restoreTaskDomState() {
  const saved = state.taskDomState;
  const root = elements['workspace-content'].querySelector('[data-task-view="detail"][data-task-context]');
  if (!saved || !root || saved.context !== root.dataset.taskContext) return;
  const currentReviewContext = root.querySelector('[data-task-review-context]')?.dataset.taskReviewContext ?? 'none';
  if (currentReviewContext !== saved.reviewContext) return;
  for (const disclosure of root.querySelectorAll('details[data-task-disclosure-key]')) {
    if (Object.hasOwn(saved.disclosures, disclosure.dataset.taskDisclosureKey)) {
      disclosure.open = saved.disclosures[disclosure.dataset.taskDisclosureKey];
    }
  }
  const review = root.querySelector('[data-task-review-context]');
  if ((review?.dataset.taskReviewContext ?? 'none') === saved.reviewContext) {
    const summary = root.querySelector('[data-task-feedback-summary]');
    if (summary) summary.value = saved.feedbackSummary ?? '';
    for (const field of root.querySelectorAll('[data-task-review-reason]')) {
      if (Object.hasOwn(saved.reviewReasons ?? {}, field.dataset.taskReviewReason)) field.value = saved.reviewReasons[field.dataset.taskReviewReason];
    }
    for (const select of root.querySelectorAll('[data-task-review-disposition]')) {
      const value = saved.reviewDrafts[select.dataset.taskReviewDisposition];
      if (!select.disabled && value !== undefined && [...select.options].some((option) => option.value === value)) select.value = value;
    }
  }
  const active = saved.activeKey
    ? [...root.querySelectorAll('[data-task-focus-key]')]
      .find((candidate) => candidate.dataset.taskFocusKey === saved.activeKey)
    : null;
  active?.focus({ preventScroll: true });
  if (active && saved.selectionStart !== null && typeof active.setSelectionRange === 'function') {
    active.setSelectionRange(saved.selectionStart, saved.selectionEnd);
  }
  restoreTaskTextSelection(root, saved.textSelection);
  window.scrollTo(saved.page.x, saved.page.y);
  for (const element of taskScrollElements(root)) {
    const position = saved.scroll[element.dataset.taskScroll];
    if (!position) continue;
    element.scrollLeft = Math.max(0, Math.min(position.left, Math.max(0, element.scrollWidth - element.clientWidth)));
    element.scrollTop = Math.max(0, Math.min(position.top, Math.max(0, element.scrollHeight - element.clientHeight)));
  }
}

function settleRoomEditorControlFocus(focusKey) {
  const generation = ++roomEditorFocusGeneration;
  const focusSelectedControl = ({ repair = false } = {}) => {
    if (generation !== roomEditorFocusGeneration) return;
    const focused = document.activeElement;
    const focusedKey = focused?.closest?.('[data-room-focus-key]')?.dataset.roomFocusKey ?? null;
    const focusIsNeutral = !focused || !focused.isConnected || focused === document.body
      || focused === document.documentElement || focused === elements['workspace-content'];
    if (repair && !focusIsNeutral && focusedKey !== focusKey) return;
    const active = [...elements['workspace-content'].querySelectorAll('[data-room-focus-key]')]
      .find((candidate) => candidate.dataset.roomFocusKey === focusKey && candidate.dataset.selected === 'true');
    active?.focus({ preventScroll: true });
  };
  focusSelectedControl();
  requestAnimationFrame(() => requestAnimationFrame(() => focusSelectedControl({ repair: true })));
}

function sourcePreview(source) {
  const preview = source.preview;
  if (preview?.state !== 'READY' || !preview.resourceUri) {
    const fallback = document.createElement('div');
    fallback.className = 'source-preview fallback';
    fallback.dataset.previewState = preview?.state ?? 'MISSING';
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', preview?.alt ?? `${source.name} source preview unavailable`);
    const label = document.createElement('strong');
    label.textContent = preview?.state === 'UNSUPPORTED' ? 'Unsupported source media' : 'Original source unavailable';
    fallback.append(label);
    return fallback;
  }
  const figure = document.createElement('figure');
  figure.className = 'source-preview-frame';
  const link = document.createElement('a');
  link.className = 'source-preview ready';
  link.dataset.previewState = 'READY';
  link.href = preview.resourceUri;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.referrerPolicy = 'no-referrer';
  link.setAttribute('aria-label', `Open ${source.name} original source image in a new tab`);
  const caption = document.createElement('figcaption');
  caption.id = `source-preview-hint-${source.id}`;
  caption.textContent = 'Open original in new tab ↗';
  link.setAttribute('aria-describedby', caption.id);
  const image = document.createElement('img');
  image.src = preview.resourceUri;
  image.alt = preview.alt || `${source.name} original source preview`;
  image.loading = visualFixture ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    const failed = document.createElement('div');
    failed.className = 'source-preview fallback';
    failed.dataset.previewState = 'LOAD_FAILED';
    failed.setAttribute('role', 'img');
    failed.setAttribute('aria-label', `${source.name} original source preview failed to load`);
    const label = document.createElement('strong'); label.textContent = 'Original source failed to load';
    failed.append(label); figure.replaceWith(failed);
  }, { once: true });
  link.append(image); figure.append(link, caption);
  return figure;
}

function card(title, tag, body, properties = []) {
  const article = document.createElement('article');
  article.className = 'card';
  const tagElement = document.createElement('span');
  tagElement.className = 'tag';
  tagElement.textContent = tag;
  const heading = document.createElement('h3');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = body;
  article.append(tagElement, heading, paragraph);
  if (properties.length) {
    const list = document.createElement('dl');
    list.className = 'property-list';
    for (const [label, value] of properties) {
      const term = document.createElement('dt');
      term.textContent = label;
      const description = document.createElement('dd');
      description.textContent = String(value ?? '—');
      list.append(term, description);
    }
    article.append(list);
  }
  return article;
}

function emptyState(title, body) {
  const section = document.createElement('section');
  section.className = 'empty';
  const wrapper = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = title;
  const text = document.createElement('span');
  text.textContent = body;
  wrapper.append(strong, text);
  section.append(wrapper);
  return section;
}

function sectionHeading(title, description) {
  const wrapper = document.createElement('div');
  wrapper.className = 'section-heading';
  const copy = document.createElement('div');
  const heading = document.createElement('h2');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = description;
  copy.append(heading, paragraph);
  wrapper.append(copy);
  return wrapper;
}

function labeledField(labelText, input) {
  const label = document.createElement('label');
  const copy = document.createElement('span'); copy.textContent = labelText;
  label.append(copy, input);
  return label;
}

function sourceIntakePanel() {
  const stagedIntake = state.sourceIntakes.find((intake) => (
    intake.state === 'STAGED' && intake.intakeId === state.resumingIntakeId
  ));
  const context = `${state.project?.projectId ?? 'none'}:${stagedIntake?.intakeId ?? 'new'}`;
  if (sourceIntakeFormCache && sourceIntakeFormContext === context) {
    const submit = sourceIntakeFormCache.querySelector('button[type="submit"]');
    submit.textContent = state.sourceMutationPending ? 'Importing…' : 'Import source image';
    if (!submit.hasAttribute('data-source-pending-was-disabled')) submit.disabled = !state.agentAccessCsrf;
    setSourceIntakeFormPending(sourceIntakeFormCache, state.sourceMutationPending);
    return sourceIntakeFormCache;
  }
  const draft = state.sourceDraft ?? {};
  const form = document.createElement('form');
  form.className = 'source-intake-form';
  form.dataset.sourceIntakeForm = '';
  const heading = document.createElement('div');
  const title = document.createElement('h2'); title.textContent = stagedIntake ? 'Resume staged source image' : 'Import source image';
  const help = document.createElement('p');
  help.textContent = 'The original PNG or WebP is stored safely in this project before it is added as a source. Importing it does not contact an image provider or approve the image.';
  heading.append(title, help);

  const file = document.createElement('input');
  file.type = 'file'; file.name = 'file'; file.accept = 'image/png,image/webp'; file.required = !stagedIntake;
  file.dataset.sourceFile = '';
  file.disabled = Boolean(stagedIntake);
  const sourceId = document.createElement('input');
  sourceId.name = 'sourceId'; sourceId.required = true; sourceId.maxLength = 128; sourceId.placeholder = 'source.family-hygiene-floor';
  sourceId.pattern = '[A-Za-z0-9][A-Za-z0-9._:\\-]{0,127}';
  sourceId.value = draft.sourceId ?? '';
  const name = document.createElement('input');
  name.name = 'name'; name.required = true; name.maxLength = 160; name.placeholder = 'Family Hygiene floor atlas';
  name.value = draft.name ?? '';
  const origin = document.createElement('select'); origin.name = 'origin';
  for (const [value, label] of [['human_upload', 'Human upload'], ['imported_generation', 'Imported generation record']]) {
    const option = document.createElement('option'); option.value = value; option.textContent = label; origin.append(option);
  }
  origin.value = stagedIntake?.origin ?? draft.origin ?? 'human_upload';
  origin.disabled = Boolean(stagedIntake);
  const prompt = document.createElement('textarea'); prompt.name = 'prompt'; prompt.maxLength = 20000; prompt.rows = 3;
  prompt.value = draft.prompt ?? '';
  const provider = document.createElement('input'); provider.name = 'provider'; provider.maxLength = 500; provider.placeholder = 'Optional provider record';
  provider.value = draft.provider ?? '';
  const model = document.createElement('input'); model.name = 'model'; model.maxLength = 500; model.placeholder = 'Optional model';
  model.value = draft.model ?? '';
  const modelVersion = document.createElement('input'); modelVersion.name = 'modelVersion'; modelVersion.maxLength = 500; modelVersion.placeholder = 'Optional model version';
  modelVersion.value = draft.modelVersion ?? '';
  const fields = document.createElement('div'); fields.className = 'source-intake-fields';
  fields.append(
    labeledField('Source image', file), labeledField('Stable source ID', sourceId),
    labeledField('Display name', name), labeledField('Origin', origin),
    labeledField('Prompt / source note', prompt), labeledField('Provider', provider),
    labeledField('Model', model), labeledField('Model version', modelVersion),
  );
  const submit = document.createElement('button');
  submit.type = 'submit'; submit.textContent = state.sourceMutationPending ? 'Importing…' : 'Import source image';
  submit.disabled = !state.agentAccessCsrf;
  const status = document.createElement('p');
  status.dataset.sourceStatus = ''; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  status.textContent = stagedIntake ? `Ready to commit staged intake ${stagedIntake.intakeId}.` : '';
  form.append(heading, fields, status, reasonedDisabledControl(
    submit,
    'Importing source images requires a local editable Studio session.',
  ));
  sourceIntakeFormCache = form;
  sourceIntakeFormContext = context;
  setSourceIntakeFormPending(form, state.sourceMutationPending);
  return form;
}

function stagedSourceIntakes() {
  const staged = state.sourceIntakes.filter((intake) => intake.state === 'STAGED');
  if (!staged.length) return null;
  const section = document.createElement('section'); section.className = 'staged-source-intakes';
  section.append(sectionHeading('Staged source intakes', 'Resume a durable intake or explicitly discard it. Staged references remain protected until one of these actions succeeds.'));
  const list = document.createElement('ul');
  for (const intake of staged) {
    const item = document.createElement('li');
    const copy = document.createElement('span');
    copy.textContent = `${intake.intakeId} · ${intake.origin} · ${intake.intake.artifact.width}×${intake.intake.artifact.height}`;
    const resume = document.createElement('button');
    resume.type = 'button'; resume.className = 'secondary'; resume.textContent = 'Resume'; resume.dataset.resumeSourceIntake = intake.intakeId;
    resume.disabled = state.sourceMutationPending;
    const discard = document.createElement('button');
    discard.type = 'button'; discard.className = 'secondary'; discard.textContent = 'Discard'; discard.dataset.discardSourceIntake = intake.intakeId;
    discard.disabled = state.sourceMutationPending;
    item.append(copy, resume, discard); list.append(item);
  }
  section.append(list);
  return section;
}

function cutterNumber(name, value, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const input = document.createElement('input');
  input.type = 'number'; input.name = name; input.value = String(value); input.min = String(min); input.max = String(max); input.step = '1';
  return input;
}

function currentCutterAtlas() {
  if (!state.project || !state.cutter || state.project.projectId !== state.cutter.projectId) return null;
  return (state.project?.snapshot.atlases ?? []).find((atlas) => (
    atlas.id === state.cutter.atlasId && atlas.sourceId === state.cutter.sourceId
  )) ?? null;
}

function cutterScrollContext() {
  if (!state.project || !state.cutter || state.project.projectId !== state.cutter.projectId) return null;
  return JSON.stringify([
    state.cutter.projectId,
    state.cutter.sourceId,
    state.cutter.atlasId,
    state.cutter.instanceId,
    state.cutter.zoom,
  ]);
}

function cutterBinding(jobId = null) {
  const cutter = state.cutter;
  if (!state.project || !cutter || state.project.projectId !== cutter.projectId) return null;
  return {
    projectId: cutter.projectId,
    sourceId: cutter.sourceId,
    atlasId: cutter.atlasId,
    instanceId: cutter.instanceId,
    jobId,
    context: JSON.stringify([
      cutter.projectId, cutter.sourceId, cutter.atlasId, cutter.instanceId, jobId,
    ]),
  };
}

function cutterBindingIsCurrent(binding) {
  return Boolean(binding
    && state.project?.projectId === binding.projectId
    && state.cutter?.projectId === binding.projectId
    && state.cutter?.sourceId === binding.sourceId
    && state.cutter?.atlasId === binding.atlasId
    && state.cutter?.instanceId === binding.instanceId);
}

function cancelCutterJobPolling() {
  cutterJobPollController.abortController?.abort();
  if (cutterJobPollController.timer !== null) clearTimeout(cutterJobPollController.timer);
  cutterJobPollController = {
    generation: cutterJobPollController.generation + 1,
    context: null,
    timer: null,
    inFlight: null,
    abortController: null,
  };
}

function scheduleCutterJobPoll(binding, delay) {
  if (!cutterBindingIsCurrent(binding)
      || cutterJobPollController.context !== binding.context) return;
  if (cutterJobPollController.timer !== null) clearTimeout(cutterJobPollController.timer);
  const generation = cutterJobPollController.generation;
  cutterJobPollController.timer = setTimeout(() => {
    if (cutterJobPollController.generation !== generation
        || cutterJobPollController.context !== binding.context
        || !cutterBindingIsCurrent(binding)) return;
    cutterJobPollController.timer = null;
    void loadCutterJob(binding.jobId);
  }, delay);
}

function clearCutterDrag() {
  const drag = cutterDrag;
  cutterDrag = null;
  if (state.cutter) delete state.cutter.frozenScale;
  state.cutterDeferredRender = false;
  if (drag?.target?.hasPointerCapture?.(drag.pointerId)) {
    try { drag.target.releasePointerCapture(drag.pointerId); } catch {}
  }
}

function settleCutterDrag(event = null) {
  if (!cutterDrag || (event?.pointerId !== undefined && event.pointerId !== cutterDrag.pointerId)) return;
  const drag = cutterDrag; const shouldRender = drag.changed || drag.selectionChanged || state.cutterDeferredRender;
  const cancelled = event?.type === 'pointercancel' || event?.type === 'lostpointercapture' || event?.type === 'cancel';
  if (state.cutter && drag.instanceId === state.cutter.instanceId) {
    if (cancelled) { state.cutter.rectangles = drag.before; state.cutter.selectedIndex = drag.priorSelectedIndex; state.cutter.dirty = drag.priorDirty; state.cutter.operations = drag.priorOperations; }
    else if (drag.changed) state.cutter.history = cutterHistoryPush(state.cutter.history, drag.before, state.cutter.rectangles);
  }
  clearCutterDrag();
  if (shouldRender || cancelled) renderWorkspace();
}

function resetCutterScroll() {
  clearCutterDrag();
  state.cutterScroll = null;
  state.cutterScrollResetPending = true;
  state.cutterDomDraft = null;
}

function captureCutterScroll() {
  if (state.cutterScrollResetPending) return;
  const scroller = elements['workspace-content'].querySelector('[data-cutter-scroll-context]');
  const context = scroller?.dataset.cutterScrollContext;
  if (!context || context !== cutterScrollContext()) return;
  state.cutterScroll = {
    context,
    left: scroller.scrollLeft,
    top: scroller.scrollTop,
    inspectorTop: elements['workspace-content'].querySelector('.rectangle-inspector')?.scrollTop ?? 0,
    listTop: elements['workspace-content'].querySelector('.cutter-cut-list')?.scrollTop ?? 0,
  };
}

function cutterControlKey(control) {
  if (!control?.matches) return null;
  if (control.hasAttribute('data-cutter-edge')) return `resize:${control.dataset.cutterResize}:${control.dataset.cutterEdge}`;
  if (control.matches('[data-cutter-grid-form] [name]')) return `grid:${control.name}`;
  if (control.hasAttribute('data-rectangle-index') && control.hasAttribute('data-rectangle-field')) {
    return `rectangle:${control.dataset.rectangleIndex}:${control.dataset.rectangleField}`;
  }
  if (control.hasAttribute('data-cutter-zoom')) return 'zoom';
  if (control.hasAttribute('data-cutter-output')) return `output:${control.dataset.cutterOutputKind}:${control.dataset.cutterOutput}`;
  if (control.hasAttribute('data-cutter-tool')) return `tool:${control.dataset.cutterTool}`;
  if (control.hasAttribute('data-cutter-view')) return `view:${control.dataset.cutterView}`;
  if (control.hasAttribute('data-cutter-zoom-action')) return `zoom-action:${control.dataset.cutterZoomAction}`;
  if (control.hasAttribute('data-cutter-grid-toggle')) return 'grid-toggle';
  if (control.hasAttribute('data-cutter-move')) return `move:${control.dataset.cutterMove}`;
  if (control.hasAttribute('data-cutter-resize')) return `resize:${control.dataset.cutterResize}`;
  return null;
}

function cutterModelFingerprint() {
  if (!state.cutter) return null;
  return JSON.stringify({
    grid: state.cutter.grid,
    rectangles: state.cutter.rectangles,
  });
}

function captureCutterDomDraft() {
  if (state.cutterScrollResetPending) return;
  const cutter = elements['workspace-content'].querySelector('[data-atlas-cutter]');
  const context = cutterScrollContext();
  if (!cutter || !context || cutter.dataset.cutterModelFingerprint !== cutterModelFingerprint()) {
    state.cutterDomDraft = null;
    return;
  }
  const controls = [...cutter.querySelectorAll('input, select, textarea')]
    .map((control) => ({
      key: cutterControlKey(control),
      value: control.value,
      checked: control instanceof HTMLInputElement ? control.checked : null,
    }))
    .filter(({ key }) => key !== null);
  const activeKey = cutter.contains(document.activeElement)
    ? cutterControlKey(document.activeElement)
    : null;
  state.cutterDomDraft = { context, controls, activeKey };
}

function restoreCutterScroll() {
  const scroller = elements['workspace-content'].querySelector('[data-cutter-scroll-context]');
  const context = scroller?.dataset.cutterScrollContext;
  if (!context) return;
  if (state.cutterScrollResetPending) {
    state.cutterScroll = { context, left: 0, top: 0 };
    state.cutterScrollResetPending = false;
    return;
  }
  if (state.cutterScroll?.context !== context) {
    state.cutterScroll = { context, left: 0, top: 0 };
    return;
  }
  scroller.scrollLeft = Math.max(0, Math.min(
    state.cutterScroll.left, scroller.scrollWidth - scroller.clientWidth,
  ));
  scroller.scrollTop = Math.max(0, Math.min(
    state.cutterScroll.top, scroller.scrollHeight - scroller.clientHeight,
  ));
  const inspector = elements['workspace-content'].querySelector('.rectangle-inspector'); if (inspector) inspector.scrollTop = state.cutterScroll.inspectorTop ?? 0;
  const list = elements['workspace-content'].querySelector('.cutter-cut-list'); if (list) list.scrollTop = state.cutterScroll.listTop ?? 0;
}

function restoreCutterDomDraft() {
  const draft = state.cutterDomDraft;
  const cutter = elements['workspace-content'].querySelector('[data-atlas-cutter]');
  if (!draft || !cutter || draft.context !== cutterScrollContext()) {
    state.cutterDomDraft = null;
    return;
  }
  const controls = [...cutter.querySelectorAll('input, select, textarea, [data-cutter-move], [data-cutter-resize]')];
  const byKey = new Map(controls.map((control) => [cutterControlKey(control), control]));
  for (const saved of draft.controls) {
    const control = byKey.get(saved.key);
    if (!control || control.disabled) continue;
    if (control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type)) {
      control.checked = saved.checked;
    } else control.value = saved.value;
  }
  const active = byKey.get(draft.activeKey);
  active?.focus({ preventScroll: true });
  state.cutterDomDraft = null;
}

function openCutter(source, { atlasId = null, view = 'edit' } = {}) {
  const existing = (state.project?.snapshot.atlases ?? []).find((atlas) => atlas.sourceId === source.id && (!atlasId || atlas.id === atlasId)) ?? null;
  if (atlasId && !existing) { showToast('This image work is no longer available. Refresh and choose it again.'); return; }
  const closedContext = state.cutterClosedContext;
  state.cutterClosedContext = null;
  const familyDefaults = source.width === 1254 && source.height === 1254;
  cancelCutterJobPolling();
  resetCutterScroll();
  state.cutter = {
    projectId: state.project.projectId,
    sourceId: source.id,
    atlasId: existing?.id ?? `atlas.${source.id}`.slice(0, 128),
    instanceId: crypto.randomUUID(),
    name: existing?.name ?? `${source.name} cuts`,
    zoom: 'fit',
    showGrid: true, snap: false, tool: 'select', selectedIndex: 0, gridOpen: false, view: view === 'outputs' ? 'outputs' : 'edit', error: null,
    history: { past: [], future: [] },
    guide: { width: familyDefaults ? 622 : Math.max(1, Math.floor(source.width / 2)), height: familyDefaults ? 622 : Math.max(1, Math.floor(source.height / 2)), x: familyDefaults ? 3 : 0, y: familyDefaults ? 3 : 0, gapX: familyDefaults ? 4 : 0, gapY: familyDefaults ? 4 : 0 },
    dirty: false,
    syncedVersion: existing?.definitionVersion ?? 0,
    savedDefinition: existing ? structuredClone({ sourceId: existing.sourceId, name: existing.name, rectangles: existing.rectangles }) : null,
    rectangles: structuredClone(existing?.rectangles ?? []),
    grid: {
      rows: 2, columns: 2,
      top: familyDefaults ? 3 : 0, right: familyDefaults ? 3 : 0,
      bottom: familyDefaults ? 3 : 0, left: familyDefaults ? 3 : 0,
      gapX: familyDefaults ? 4 : 0, gapY: familyDefaults ? 4 : 0,
    },
    operations: { define: null, preview: null, commit: null, cancel: null, retry: null, discard: null },
  };
  if (closedContext?.projectId === state.cutter.projectId && closedContext.sourceId === source.id
      && closedContext.atlasId === state.cutter.atlasId && closedContext.view === state.cutter.view) {
    state.cutter.restoreViewContext = { x: closedContext.x, y: closedContext.y, focus: null };
  }
  state.cutterJob = null;
  state.cutterJobEvents = [];
  if (existing?.latestPreviewJobId) void loadCutterJob(existing.latestPreviewJobId);
  renderWorkspace();
}

async function loadCutterJob(jobId, { throwOnError = false } = {}) {
  const binding = cutterBinding(jobId);
  if (!binding || !jobId) return false;
  if (cutterJobPollController.context !== binding.context) {
    cancelCutterJobPolling();
    cutterJobPollController.context = binding.context;
  }
  if (cutterJobPollController.timer !== null) {
    clearTimeout(cutterJobPollController.timer);
    cutterJobPollController.timer = null;
  }
  if (!cutterJobPollController.inFlight) {
    const generation = cutterJobPollController.generation;
    const abortController = new AbortController();
    cutterJobPollController.abortController = abortController;
    cutterJobPollController.inFlight = (async () => {
      try {
        const response = await api(
          `/api/projects/${encodeURIComponent(binding.projectId)}/jobs/${encodeURIComponent(jobId)}`,
          { signal: abortController.signal },
        );
        if (cutterJobPollController.generation !== generation
            || cutterJobPollController.context !== binding.context
            || !cutterBindingIsCurrent(binding)) return false;
        if (response.projectId !== binding.projectId || response.job?.atlasId !== binding.atlasId
            || response.job?.sourceId !== binding.sourceId || response.job?.jobId !== jobId) {
          cancelCutterJobPolling();
          return false;
        }
        const currentAtlas = currentCutterAtlas();
        if (currentAtlas?.sourceId !== binding.sourceId || currentAtlas?.latestPreviewJobId !== jobId) {
          cancelCutterJobPolling();
          return false;
        }
        const priorRenderFingerprint = JSON.stringify({
          job: state.cutterJob,
          events: state.cutterJobEvents,
          operations: state.cutter.operations,
        });
        state.cutterJob = response.job;
        state.cutterJobEvents = response.events ?? [];
        const operations = state.cutter.operations;
        if (operations.preview?.jobId === jobId) operations.preview = null;
        if (operations.commit?.jobId === jobId && response.job.state === 'APPLIED') operations.commit = null;
        if (operations.cancel && (response.job.cancelRequested || response.job.state === 'CANCELLED')) operations.cancel = null;
        if (operations.retry && response.job.attempt > operations.retry.expectedAttempt) operations.retry = null;
        if (operations.discard && response.job.state === 'DISCARDED') operations.discard = null;
        const nextRenderFingerprint = JSON.stringify({
          job: state.cutterJob,
          events: state.cutterJobEvents,
          operations: state.cutter.operations,
        });
        if (priorRenderFingerprint !== nextRenderFingerprint) {
          renderWorkspace({ preserveCutterDraft: true });
        }
        if (['QUEUED', 'RUNNING'].includes(response.job.state)) scheduleCutterJobPoll(binding, 300);
        else cancelCutterJobPolling();
        return true;
      } catch (error) {
        if (cutterJobPollController.generation === generation
            && cutterJobPollController.context === binding.context
            && cutterBindingIsCurrent(binding)) {
          if (error.name !== 'AbortError') showToast(`${error.code || 'ERROR'}: ${error.message}`);
          const currentAtlas = currentCutterAtlas();
          const retryableCurrentJob = currentAtlas?.latestPreviewJobId === jobId
            && (!state.cutterJob || (state.cutterJob.jobId === jobId
              && ['QUEUED', 'RUNNING'].includes(state.cutterJob.state)));
          if (error.name !== 'AbortError' && retryableCurrentJob) {
            scheduleCutterJobPoll(binding, 1000);
          }
        }
        throw error;
      }
    })();
    cutterJobPollController.inFlight.finally(() => {
      if (cutterJobPollController.generation === generation
          && cutterJobPollController.context === binding.context) {
        cutterJobPollController.inFlight = null;
        cutterJobPollController.abortController = null;
      }
    }).catch(() => {});
  }
  try {
    return await cutterJobPollController.inFlight;
  } catch (error) {
    if (throwOnError) throw error;
    return false;
  }
}

function invalidateCutterOperations() {
  if (state.cutter) state.cutter.operations = {
    define: null, preview: null, commit: null, cancel: null, retry: null, discard: null,
  };
}

function markCutterDefinitionDirty() {
  if (!state.cutter) return;
  const { cancel, retry, discard } = state.cutter.operations;
  state.cutter.dirty = cutterDefinitionChanged(state.cutter, state.cutter.savedDefinition);
  state.cutter.operations = {
    define: null, preview: null, commit: null, cancel, retry, discard,
  };
}

function cutterPreviewCard(output, index, projectId) {
  const card = cutterOutputCard(output, index, projectId);
  if (output.sliceId) {
    card.append(savedOutputLibraryActions(output));
    if (animationSupported()) {
      const label = document.createElement('label'), check = document.createElement('input');
      check.type = 'checkbox'; check.dataset.animationSelectCut = output.sliceId; check.dataset.sliceVersion = String(output.version);
      label.append(check, document.createTextNode('Use in Animation')); card.append(label);
    }
  }
  return card;
}

function savedOutputLibraryActions(slice) {
  const actions = document.createElement('div'); actions.className = 'saved-output-library-actions';
  const consumers = savedOutputConsumers(state.project?.snapshot, slice);
  for (const { contentKind, asset } of consumers) {
    const link = document.createElement('button'); link.type = 'button'; link.className = 'secondary';
    link.textContent = `Open ${asset.name} in Library`;
    Object.assign(link.dataset, { libraryAction: 'details', libraryKind: contentKind, libraryAssetId: asset.assetId,
      libraryAssetVersion: String(asset.assetVersion), libraryMetadataVersion: String(asset.metadataVersion) });
    actions.append(link);
  }
  const create = createAssetFromSliceButton(slice);
  create.textContent = consumers.length ? 'Create another Library asset' : 'Create Library asset';
  create.title = 'Opens an asset draft to set its use, size and placement. This does not approve or publish anything.';
  actions.append(create); return actions;
}

function cutterOutputs(atlas = currentCutterAtlas()) {
  const preview = state.cutterJob?.state === 'SUCCEEDED'
    ? (state.cutterJob.outputs ?? []).map(output => ({ ...output, rectangle: atlas?.rectangles.find(rect => rect.rectangleId === output.rectangleId) })) : [];
  return { preview, saved: atlas?.sliceHeads ?? [] };
}

let sourceLibraryController = null;
let sourceLibraryControllerKey = null;

function renderSourceLibraryWorkflow(atlas) {
  const projectId = state.project.projectId;
  const key = `${projectId}:${atlas.id}`;
  const context = { projectId, revision: state.project.revision, atlas, job: state.cutterJob };
  if (sourceLibraryControllerKey !== key) {
    sourceLibraryController?.dispose();
    sourceLibraryControllerKey = key;
    sourceLibraryController = createSourceLibraryController({
      context,
      request: (action, body) => api(`/api/projects/${encodeURIComponent(projectId)}/atlases/${encodeURIComponent(atlas.id)}/library/${action}`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: JSON.stringify(body),
      }),
      onRecheck: () => loadProject(projectId),
      onSaved: async () => {
        await loadProject(projectId);
        const jobId = currentCutterAtlas()?.latestPreviewJobId;
        if (jobId) await loadCutterJob(jobId, { throwOnError: true });
      },
      onBusy: pending => {
        setCutterPending(pending);
        for (const node of elements['workspace-content'].querySelectorAll('[data-atlas-cutter] button, [data-atlas-cutter] input, [data-atlas-cutter] select')) {
          if (node.closest('[data-source-library]')) continue;
          if (pending) { if (!node.hasAttribute('data-library-was-disabled')) node.dataset.libraryWasDisabled = String(node.disabled); node.disabled = true; }
          else if (node.hasAttribute('data-library-was-disabled')) { node.disabled = node.dataset.libraryWasDisabled === 'true'; delete node.dataset.libraryWasDisabled; }
        }
        if (!pending) renderWorkspace({ preserveCutterDraft: true });
      },
      onOpenAsset: saved => {
        const pin = libraryAssetPin(saved, 'image');
        if (pin) libraryOpenSavedDetail(pin);
      },
    });
  } else sourceLibraryController.update(context);
  return sourceLibraryController.element;
}

function renderCutter(source) {
  const cutter = state.cutter; const atlas = currentCutterAtlas();
  cutter.dirty = cutterDefinitionChanged(cutter, cutter.savedDefinition);
  const libraryWorkflow = atlas && state.uiMode !== 'remote' ? renderSourceLibraryWorkflow(atlas) : null;
  if (sourceLibraryController?.hasUncertain()) cutter.view = 'outputs';
  const section = renderCutterEditor({ cutter, source, atlas, pending: state.cutterPending || state.sourceMutationPending, job: state.cutterJob });
  section.dataset.cutterModelFingerprint = cutterModelFingerprint(); section.inert = state.sourceMutationPending;
  const actions = document.createElement('div'); actions.className = 'cutter-actions';
  const unresolvedJob = state.cutterJob && !['APPLIED', 'DISCARDED'].includes(state.cutterJob.state);
  const save = document.createElement('button'); save.type = 'button'; save.textContent = 'Save cut layout'; save.dataset.saveAtlas = '';
  if (cutter.operations?.define) save.textContent = 'Retry Save cut layout';
  const preview = document.createElement('button'); preview.type = 'button'; preview.className = 'secondary'; preview.textContent = 'Generate output images'; preview.dataset.previewAtlas = '';
  for (const control of [save, preview]) {
    const wrapper = document.createElement('span'); wrapper.className = 'cutter-action-reason'; wrapper.append(control); actions.append(wrapper);
  }
  if (state.cutterJob && ['QUEUED', 'RUNNING'].includes(state.cutterJob.state) && !state.cutterJob.cancelRequested) {
    const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'secondary'; cancel.textContent = 'Cancel job'; cancel.dataset.cancelCutterJob = '';
    cancel.disabled = state.cutterPending;
    actions.append(cancel);
  }
  if (state.cutterJob && ['FAILED', 'CANCELLED'].includes(state.cutterJob.state) && state.cutterJob.attempt < MAX_ATLAS_JOB_ATTEMPTS) {
    const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'secondary'; retry.textContent = 'Retry job'; retry.dataset.retryCutterJob = '';
    retry.disabled = state.cutterPending;
    actions.append(retry);
  }
  if (state.cutterJob && ['SUCCEEDED', 'FAILED', 'CANCELLED'].includes(state.cutterJob.state)) {
    const discard = document.createElement('button'); discard.type = 'button'; discard.className = 'secondary';
    discard.textContent = 'Discard generated results'; discard.dataset.discardCutterJob = '';
    discard.disabled = state.cutterPending;
    actions.append(discard);
  }
  const status = document.createElement('span'); status.className = 'cutter-job-status';
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const jobError = state.cutterJob?.error;
  const cancellationText = state.cutterJob?.cancelRequested ? ' · cancellation requested' : '';
  const errorText = jobError ? ` · ${jobError.code || 'JOB_FAILED'}: ${jobError.message || 'Preview processing failed.'}` : '';
  status.textContent = state.cutterJob
    ? `${({ QUEUED: 'Queued', RUNNING: 'Generating output images', SUCCEEDED: 'Generated images ready to save', APPLIED: 'Output images saved', CANCELLED: 'Cancelled', FAILED: 'Image generation failed', DISCARDED: 'Generated results discarded' })[state.cutterJob.state]} · ${state.cutterJob.progress.current}/${state.cutterJob.progress.total}${cancellationText}${errorText}`
    : (cutter.dirty ? 'Unsaved cut layout changes' : atlas ? 'Cut layout saved' : 'Save the cut layout before generating images');
  actions.append(status); section.append(actions);
  syncCutterActions(section, { cutter, source, atlas, pending: state.cutterPending || state.sourceMutationPending, job: state.cutterJob });

  if (unresolvedJob && cutter.dirty) {
    const guidance = document.createElement('p'); guidance.className = 'cutter-note';
    guidance.textContent = state.cutterJob.state === 'SUCCEEDED'
      ? 'Your unsaved cut edits are not included in the generated images. Save or discard those results before saving the edited layout.'
      : ['FAILED', 'CANCELLED'].includes(state.cutterJob.state)
        ? 'These edits are local. Retry or discard this job before saving a replacement definition.'
        : 'These edits are local. Cancel the running job, wait for cancellation, then discard it before saving a replacement definition.';
    section.append(guidance);
  }
  if (state.cutterJob && ['FAILED', 'CANCELLED'].includes(state.cutterJob.state)
      && state.cutterJob.attempt >= MAX_ATLAS_JOB_ATTEMPTS) {
    const exhausted = document.createElement('p'); exhausted.className = 'cutter-note';
    exhausted.textContent = 'The bounded retry limit is exhausted. Discard this job before starting a replacement preview.';
    section.append(exhausted);
  }
  if (state.cutterJobEvents.length) {
    const history = document.createElement('ol'); history.className = 'cutter-job-events';
    for (const entry of state.cutterJobEvents) {
      const item = document.createElement('li');
      item.dataset.jobEventSequence = String(entry.sequence); item.dataset.jobEventType = entry.type;
      const label = document.createElement('strong'); label.textContent = `${entry.type} · attempt ${entry.attempt}`;
      const detail = document.createElement('span');
      detail.textContent = `${entry.progress.current}/${entry.progress.total}${entry.safePoint ? ` · ${entry.safePoint}` : ''} · ${entry.occurredAt}`;
      item.append(label, detail); history.append(item);
    }
    const disclosure = document.createElement('details'); disclosure.className = 'cutter-processing-history'; const summary = document.createElement('summary'); summary.textContent = 'Processing history'; disclosure.append(summary, history); section.append(disclosure);
  }


  const outputs = cutterOutputs(atlas);
  if (cutter.view === 'outputs') {
    if (libraryWorkflow) section.append(libraryWorkflow);
    else section.append(emptyState('No output images yet', 'Save your cut layout, then generate images from the included areas.'));
    if (animationSupported() && (outputs.saved.length || outputs.preview.length)) {
      const animation = document.createElement('details'); animation.className = 'cutter-animation-outputs';
      const heading = document.createElement('summary'); heading.textContent = 'Use cuts as Animation frames instead';
      const help = document.createElement('p'); help.textContent = 'Frames do not need separate Library image cards. Prepare the exact cuts here, then select the frames for one Animation. Existing saved frames and their versions stay available.';
      animation.append(heading, help);
      if (outputs.preview.length) {
        const commit = document.createElement('button'); commit.type = 'button'; commit.dataset.commitAtlas = '';
        commit.textContent = `Save ${outputs.preview.length} cuts for Animation`; commit.disabled = state.cutterPending;
        animation.append(commit);
      }
      if (outputs.saved.length) {
        const grid = document.createElement('div'); grid.className = 'slice-preview-grid committed';
        outputs.saved.forEach((output, index) => grid.append(cutterPreviewCard(output, index, state.project.projectId)));
        const create = document.createElement('button'); create.type = 'button'; create.dataset.createAnimation = '';
        create.textContent = 'Create Animation from selected saved images'; create.disabled = !animationCanMutate();
        animation.append(grid, create);
      }
      section.append(animation);
    }
  } else if (cutter.view === 'detail') {
    const output = outputs[cutter.outputKind]?.[cutter.outputIndex];
    const back = document.createElement('button'); back.type = 'button'; back.className = 'studio-back-button secondary'; back.dataset.cutterView = 'outputs'; back.textContent = 'Back to View Output';
    back.disabled = state.cutterPending || state.sourceMutationPending;
    section.querySelector('[data-close-cutter]')?.remove(); section.prepend(back);
    if (output) {
      const detail = document.createElement('section'); detail.className = 'cutter-output-detail';
      detail.append(cutterOutputCard(output, cutter.outputIndex, state.project.projectId)); detail.querySelector('[data-cutter-output]')?.remove();
      const facts = document.createElement('div'); const h = document.createElement('h3'); h.textContent = cutterOutputName(output, cutter.outputIndex); facts.append(h);
      const rect = output.rectangle;
      for (const text of [source.name, rect ? `Left ${rect.x}, top ${rect.y} · ${rect.width} × ${rect.height} source pixels` : `${output.width} × ${output.height} pixels`, output.sliceId ? `Saved cut version ${output.version}` : 'Temporary preview until saved']) { const row = document.createElement('p'); row.textContent = text; facts.append(row); }
      const link = document.createElement('a'); link.href = source.preview.resourceUri; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open original source image ↗'; facts.append(link);
      if (output.sliceId) { const id = document.createElement('small'); id.textContent = output.sliceId; facts.append(id, savedOutputLibraryActions(output)); }
      detail.append(facts); section.append(detail);
    } else section.append(emptyState('Output no longer available', 'Return to output images to inspect the current saved or preview results.'));
  }
  return section;
}

function setCutterView(view) {
  const cutter = state.cutter; if (!cutter || cutter.view === view) return;
  cutter.viewContexts ??= {};
  cutter.viewContexts[cutter.view] = { x: window.scrollX, y: window.scrollY,
    focus: cutter.view === 'edit' ? cutter.lastEditingFocusKey ?? cutterControlKey(document.activeElement) : cutterControlKey(document.activeElement) };
  cutter.viewGeneration = (cutter.viewGeneration ?? 0) + 1;
  cutter.view = view; cutter.gridOpen = false; cutter.restoreViewContext = cutter.viewContexts[view] ?? { x: 0, y: 0, focus: null };
}

function syncCurrentCutterCanvas() {
  if (!state.cutter || state.workspace !== 'sources') return;
  state.cutter.dirty = cutterDefinitionChanged(state.cutter, state.cutter.savedDefinition);
  const section = elements['workspace-content'].querySelector('[data-atlas-cutter]');
  const source = state.project?.snapshot.sources.find(item => item.id === state.cutter.sourceId);
  if (!section || !source || state.cutter.view !== 'edit') return;
  syncCutterCanvas(section, { cutter: state.cutter, source, atlas: currentCutterAtlas(), pending: state.cutterPending || state.sourceMutationPending, job: state.cutterJob });
  const scroll = section.querySelector('[data-cutter-scroll-context]'); if (scroll) scroll.dataset.cutterScrollContext = cutterScrollContext();
}

function applyCutterRectangles(rectangles, { selectedIndex = state.cutter?.selectedIndex ?? 0, record = true } = {}) {
  if (!state.cutter) return;
  if (record) state.cutter.history = cutterHistoryPush(state.cutter.history, state.cutter.rectangles, rectangles);
  state.cutter.rectangles = rectangles; state.cutter.selectedIndex = Math.max(0, Math.min(selectedIndex, rectangles.length - 1));
  state.cutter.error = null; markCutterDefinitionDirty(); renderWorkspace();
}

function sourceTechnicalDetails(item) {
  const details = document.createElement('details'); details.className = 'source-technical-details';
  const summary = document.createElement('summary'); summary.textContent = 'Technical details'; details.append(summary);
  const properties = [
    ['Source ID', item.id], ['Artifact', item.artifactUri], ['Origin', item.provenance.origin || 'legacy'],
    ['Lifecycle', item.lifecycle?.state ?? 'LEGACY_REGISTERED'],
    ['Review', item.review?.disposition ?? 'LEGACY_UNREVIEWED'], ['Seed', item.provenance.seed],
    ['Bytes', item.byteSize], ['Provider', item.provenance.provider || item.provenance.generator],
    ['Model', item.provenance.model],
  ];
  const list = document.createElement('dl'); list.className = 'property-list';
  for (const [label, value] of properties) {
    if (value === undefined || value === null || value === '') continue;
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = String(value);
    list.append(term, description);
  }
  details.append(list); return details;
}

function reasonedDisabledControl(control, reason) {
  if (!control.disabled || !reason) return control;
  control.title = reason;
  const wrapper = document.createElement('span'); wrapper.className = 'disabled-control-reason';
  wrapper.tabIndex = 0; wrapper.title = reason; wrapper.dataset.disabledReason = reason;
  wrapper.setAttribute('aria-label', `${control.textContent}. Unavailable: ${reason}`);
  wrapper.append(control); return wrapper;
}

function sourceStatusBadge(presentation) {
  const badge = document.createElement('span'); badge.className = 'source-status-badge';
  badge.dataset.sourceStatus = presentation.key; badge.textContent = presentation.label; return badge;
}

function renderSourcesNavigation(reviewCounts) {
  const fragment = document.createDocumentFragment();
  const header = document.createElement('header'); header.className = 'sources-header';
  const copy = document.createElement('div');
  const title = document.createElement('h2'); title.textContent = 'Sources';
  const description = document.createElement('p');
  description.textContent = 'Keep your original images and create reusable images from them.';
  copy.append(title, description); header.append(copy);
  if (state.sourcesUi.tab === 'images') {
    const importButton = document.createElement('button'); importButton.type = 'button';
    importButton.dataset.sourceImportToggle = ''; importButton.setAttribute('aria-expanded', String(state.sourcesUi.importOpen));
    importButton.textContent = state.sourcesUi.importOpen ? 'Close import' : 'Import source image'; header.append(importButton);
  }
  fragment.append(header);
  const tabs = document.createElement('nav'); tabs.className = 'sources-tabs library-tabs'; tabs.setAttribute('aria-label', 'Source sections');
  for (const [tab, label] of [['images', 'Source Images'], ['workbench', 'Image Workbench']]) {
    const button = document.createElement('button'); button.type = 'button'; button.className = `library-tab${state.sourcesUi.tab === tab ? ' selected' : ''}`;
    const count = reviewCounts[tab];
    button.dataset.sourcesTab = tab; button.textContent = count ? `${label} (${count})` : label;
    button.title = count ? `${count} ${count === 1 ? 'item needs' : 'items need'} your review` : 'No items need your review';
    button.setAttribute('aria-label', `${label}${count ? `, ${count} needing review` : ''}`);
    button.setAttribute('aria-current', state.sourcesUi.tab === tab ? 'page' : 'false'); tabs.append(button);
  }
  fragment.append(tabs);
  const controls = document.createElement('div'); controls.className = 'sources-filters';
  const searchLabel = document.createElement('label'); searchLabel.className = 'sources-filter sources-filter-search';
  const searchCopy = document.createElement('span'); searchCopy.textContent = 'Search';
  const search = document.createElement('input'); search.type = 'search'; search.dataset.sourcesSearch = '';
  search.placeholder = state.sourcesUi.tab === 'images' ? 'Names, source IDs and provenance' : 'Work, source and saved outputs';
  search.value = state.sourcesUi.search; searchLabel.append(searchCopy, search);
  const attentionLabel = document.createElement('label'); attentionLabel.className = 'sources-filter';
  const attentionCopy = document.createElement('span'); attentionCopy.textContent = 'Status';
  const attention = document.createElement('select'); attention.dataset.sourcesAttention = '';
  for (const [value, label] of [['all', 'All statuses'], ['needs-review', `Needs review (${reviewCounts[state.sourcesUi.tab]})`]]) {
    const option = document.createElement('option'); option.value = value; option.textContent = label; attention.append(option);
  }
  attention.value = state.sourcesUi.attention; attentionLabel.append(attentionCopy, attention);
  controls.append(searchLabel, attentionLabel); fragment.append(controls); return fragment;
}

function renderSourceImageCard(item) {
  const lifecycle = item.lifecycle?.state ?? 'LEGACY_REGISTERED';
  const review = item.review?.disposition ?? 'LEGACY_UNREVIEWED';
  const presentation = sourceStatusPresentation(item);
  const sourceCard = document.createElement('article'); sourceCard.className = 'card source-card'; sourceCard.dataset.sourceId = item.id;
  sourceCard.append(sourcePreview(item));
  const eyebrow = document.createElement('span'); eyebrow.className = 'tag'; eyebrow.textContent = 'Original image';
  const title = document.createElement('h3'); title.textContent = item.name;
  const dimensions = document.createElement('p'); dimensions.className = 'source-card-summary';
  dimensions.textContent = `${item.mediaType === 'image/png' ? 'PNG' : item.mediaType}${item.width && item.height ? ` · ${item.width} × ${item.height} px` : ''}`;
  const status = document.createElement('div'); status.className = 'source-card-status';
  const explanation = document.createElement('p'); explanation.textContent = presentation.explanation;
  status.append(sourceStatusBadge(presentation), explanation);
  const work = imageWorkbenchEntries(state.project?.snapshot).filter(entry => entry.source?.id === item.id);
  const outputCount = work.reduce((count, entry) => count + (entry.atlas.sliceHeads?.length ?? 0), 0);
  if (outputCount) {
    const relationship = document.createElement('p'); relationship.textContent = `Used to create ${outputCount} saved output ${outputCount === 1 ? 'image' : 'images'}.`;
    status.append(relationship);
  }
  sourceCard.append(eyebrow, title, dimensions, status);
  const actions = document.createElement('div'); actions.className = 'source-review-actions';
  if (lifecycle === 'REVIEWED' && review === 'PENDING') {
    for (const [disposition, label] of [['APPROVED', 'Approve source'], ['REJECTED', 'Reject source']]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
      button.dataset.sourceReviewDecision = disposition; button.dataset.sourceId = item.id;
      if (disposition === 'REJECTED') button.className = 'secondary'; button.disabled = state.sourceMutationPending || !state.agentAccessCsrf;
      actions.append(reasonedDisabledControl(button, state.sourceMutationPending
        ? 'Another source change is being saved.'
        : 'Source review decisions require a local editable Studio session.'));
    }
  } else if (['IMPORTED', 'GENERATED'].includes(lifecycle) && review === 'PENDING') {
    const propose = document.createElement('button'); propose.type = 'button'; propose.textContent = 'Submit for review';
    propose.className = 'secondary'; propose.dataset.sourceReviewPropose = ''; propose.dataset.sourceId = item.id;
    propose.disabled = state.sourceMutationPending || !state.agentAccessCsrf;
    actions.append(reasonedDisabledControl(propose, state.sourceMutationPending
      ? 'Another source change is being saved.'
      : 'Submitting a source for review requires a local editable Studio session.'));
  }
  if (lifecycle === 'APPROVED_SOURCE' && review === 'USER_APPROVED' && item.mediaType === 'image/png') {
    const cutterButton = document.createElement('button'); cutterButton.type = 'button'; cutterButton.textContent = work.length ? 'Open existing image work' : 'Start image work';
    if (work.length === 1) { cutterButton.dataset.openAtlas = work[0].atlas.id; cutterButton.dataset.openCutterView = outputCount ? 'outputs' : 'edit'; }
    if (work.length > 1) cutterButton.dataset.showSourceWork = item.id;
    cutterButton.dataset.openCutter = item.id; cutterButton.className = 'secondary';
    cutterButton.disabled = state.cutterPending || state.sourceMutationPending;
    actions.append(reasonedDisabledControl(cutterButton, 'Image work is temporarily unavailable while another source operation finishes.'));
  }
  sourceCard.append(actions, sourceTechnicalDetails(item)); return sourceCard;
}

function renderSourceImages(items) {
  const fragment = document.createDocumentFragment();
  if (state.sourcesUi.importOpen) fragment.append(sourceIntakePanel());
  const staged = stagedSourceIntakes(); if (staged) fragment.append(staged);
  const visible = filterSourceImages(items, state.sourcesUi);
  const count = document.createElement('p'); count.className = 'sources-result-count'; count.setAttribute('aria-live', 'polite');
  count.textContent = `${visible.length} of ${items.length} source ${items.length === 1 ? 'image' : 'images'}`; fragment.append(count);
  if (!visible.length) {
    const narrowed = state.sourcesUi.search.trim() || state.sourcesUi.attention !== 'all';
    fragment.append(emptyState(narrowed ? 'No matching source images' : 'No source images yet', narrowed
      ? 'Clear the search or status filter to see the other originals.'
      : 'Import a PNG or WebP together with the available information about where it came from.'));
    return fragment;
  }
  const grid = document.createElement('div'); grid.className = 'card-grid source-grid';
  for (const item of visible) grid.append(renderSourceImageCard(item)); fragment.append(grid); return fragment;
}

function renderWorkbenchCard(entry) {
  const { atlas, source } = entry; const presentation = workbenchStatusPresentation(entry);
  const article = document.createElement('article'); article.className = 'card source-card workbench-card'; article.dataset.atlasId = atlas.id;
  const outputs = atlas.sliceHeads ?? [];
  const previews = document.createElement('div'); previews.className = 'workbench-output-previews';
  for (const [index, slice] of outputs.slice(0, 4).entries()) {
    previews.append(safeV2Preview({ name: savedSliceLabel(slice, index + 1), kind: 'surface', sliceBinding: slice, preview: slice.preview }));
  }
  if (!outputs.length) previews.textContent = 'No output images yet';
  article.append(previews);
  const eyebrow = document.createElement('span'); eyebrow.className = 'tag'; eyebrow.textContent = 'Image work';
  const title = document.createElement('h3'); title.textContent = atlas.name;
  const summary = document.createElement('p'); summary.className = 'source-card-summary';
  summary.append(document.createTextNode('Created from: '));
  const original = document.createElement('button'); original.type = 'button'; original.className = 'source-original-link';
  original.dataset.viewSource = atlas.sourceId; original.textContent = source?.name ?? atlas.sourceId; original.disabled = !source;
  summary.append(original);
  const status = document.createElement('div'); status.className = 'source-card-status';
  const explanation = document.createElement('p'); explanation.textContent = presentation.explanation;
  status.append(sourceStatusBadge(presentation), explanation); article.append(eyebrow, title, summary, status);
  const actions = document.createElement('div'); actions.className = 'source-review-actions';
  if (source) {
    for (const [view, label] of outputs.length ? [['edit', 'Cut images'], ['outputs', 'View Output']] : [['edit', 'Cut images']]) {
      const open = document.createElement('button'); open.type = 'button'; open.className = 'secondary';
      Object.assign(open.dataset, { openCutter: source.id, openAtlas: atlas.id, openCutterView: view }); open.textContent = label;
      open.disabled = state.cutterPending || state.sourceMutationPending;
      actions.append(reasonedDisabledControl(open, 'Image work is temporarily unavailable while another source operation finishes.'));
    }
  }
  article.append(actions);
  const details = document.createElement('details'); details.className = 'source-technical-details';
  const detailSummary = document.createElement('summary'); detailSummary.textContent = 'Technical details';
  const list = document.createElement('dl'); list.className = 'property-list';
  for (const [label, value] of [['Atlas ID', atlas.id], ['Source ID', atlas.sourceId], ['Definition version', atlas.definitionVersion], ['Latest preview job', atlas.latestPreviewJobId]]) {
    if (value === undefined || value === null || value === '') continue;
    const term = document.createElement('dt'); term.textContent = label; const description = document.createElement('dd'); description.textContent = String(value); list.append(term, description);
  }
  details.append(detailSummary, list); article.append(details); return article;
}

function renderImageWorkbench(snapshot) {
  const fragment = document.createDocumentFragment();
  const entries = imageWorkbenchEntries(snapshot); const visible = filterImageWorkbench(entries, state.sourcesUi);
  const outputCount = visible.reduce((count, entry) => count + (entry.atlas.sliceHeads?.length ?? 0), 0);
  const count = document.createElement('p'); count.className = 'sources-result-count'; count.setAttribute('aria-live', 'polite');
  count.textContent = `${visible.length} of ${entries.length} image ${entries.length === 1 ? 'work item' : 'work items'} · ${outputCount} saved output images`; fragment.append(count);
  if (!visible.length) {
    const filtered = state.sourcesUi.search.trim() || state.sourcesUi.attention !== 'all';
    fragment.append(emptyState(filtered ? 'No matching image work' : 'No image work yet', filtered
      ? (state.sourcesUi.attention === 'needs-review'
        ? 'No Image Workbench item needs review. Unsaved cutting work is not a review request.'
        : 'Clear the search or status filter to see other image work.')
      : 'Open an approved original from Source Images to begin non-destructive cutting and preparation.'));
    return fragment;
  }
  if (visible.length) {
    const grid = document.createElement('div'); grid.className = 'card-grid source-grid workbench-grid';
    for (const entry of visible) grid.append(renderWorkbenchCard(entry)); fragment.append(grid);
  }
  return fragment;
}

function renderSources(items) {
  const fragment = document.createDocumentFragment();
  const cutterSource = state.cutter && items.find((source) => source.id === state.cutter.sourceId);
  if (cutterSource) { fragment.append(renderCutter(cutterSource)); return fragment; }
  const root = document.createElement('section'); root.className = 'sources-workspace'; root.dataset.sourcesWorkspace = '';
  root.append(renderSourcesNavigation(sourceReviewCounts(state.project?.snapshot)));
  root.append(state.sourcesUi.tab === 'images' ? renderSourceImages(items) : renderImageWorkbench(state.project?.snapshot));
  fragment.append(root);
  return fragment;
}

function rerenderSourcesWorkspace({ focus = null, selectionStart = null, selectionEnd = null } = {}) {
  if (state.workspace !== 'sources' || !state.project) return;
  elements['workspace-content'].replaceChildren(renderSources(state.project.snapshot.sources));
  elements['workspace-content'].dataset.renderedProjectId = state.project.projectId;
  elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
  queueMicrotask(libraryCollectPreviewUrls);
  if (!focus) return;
  const control = elements['workspace-content'].querySelector(focus);
  control?.focus({ preventScroll: true });
  if (control instanceof HTMLInputElement && selectionStart !== null) {
    control.setSelectionRange(selectionStart, selectionEnd ?? selectionStart);
  }
}

function renderOverview(snapshot) {
  const fragment = document.createDocumentFragment();
  const isActiveGrant = (grant) => !grant.revokedAt
    && (!grant.expiresAt || Date.parse(grant.expiresAt) > Date.now())
    && !['REVOKED', 'EXPIRED', 'LEGACY_UNBOUND'].includes(grant.status);
  const activeGrants = snapshot.grants.filter(isActiveGrant);
  const visibleGrant = activeGrants.at(-1) || snapshot.grants.at(-1);
  const metrics = document.createElement('div');
  metrics.className = 'metric-grid';
  const v2Assets = (snapshot.assetLibrary?.assets?.length ?? 0) + currentAssemblyLibrary(snapshot).assets.length + currentClipLibrary(snapshot).assets.length;
  const roomVariants = snapshot.roomLibrary?.variants?.length ?? snapshot.rooms.length;
  const pendingProposals = (snapshot.assetLibrary?.proposals?.filter(({ state: proposalState }) => proposalState === 'PENDING').length ?? 0)
    + (snapshot.roomLibrary?.proposals?.filter(({ state: proposalState }) => proposalState === 'PENDING').length ?? 0)
    + currentAssemblyLibrary(snapshot).proposals.filter(proposal => proposal.status === 'PENDING').length
    + currentClipLibrary(snapshot).proposals.filter(proposal => proposal.status === 'PENDING').length;
  const tasksAvailable = state.tasksAvailability === 'AVAILABLE';
  const taskAttention = tasksAvailable
    ? state.tasks.map((entry) => ({ entry, attention: taskAttentionPresentation(entry) })).filter(({ attention }) => attention)
    : [];
  const taskConflicts = taskAttention.filter(({ attention }) => attention.kind === 'CONFLICT');
  const roomAttention = currentRoomLibrary(snapshot).variants.map((entry) => ({ entry, projection: roomHeadFindingProjection(entry) }))
    .filter(({ projection }) => projection.state !== 'AVAILABLE' || projection.errors.length > 0);
  const savedRoomErrors = roomAttention.reduce((total, { projection }) => (
    projection.state === 'AVAILABLE' ? total + projection.errors.length : total
  ), 0);
  const values = [
    ['Sources', snapshot.sources.length], ['Assets', snapshot.assets.length + v2Assets],
    ['Rooms', roomVariants], ['Levels', snapshot.levels.length],
    ...(snapshot.assetLibrary ? [['Pending reviews', pendingProposals]] : []),
    ['Tasks needing you', tasksAvailable ? taskAttention.length : '—'], ['Task conflicts', tasksAvailable ? taskConflicts.length : '—'],
    ['Saved room errors', savedRoomErrors],
    ['Active grants', activeGrants.length],
  ];
  for (const [label, value] of values) {
    const metric = document.createElement('article');
    metric.className = 'metric';
    const small = document.createElement('small'); small.textContent = label;
    const strong = document.createElement('strong'); strong.textContent = value;
    metric.append(small, strong); metrics.append(metric);
  }
  fragment.append(metrics);
  const attention = document.createElement('section'); attention.className = 'overview-attention';
  attention.append(sectionHeading('Needs your attention', 'These are read-only signals from saved task reviews and exact saved room heads. Nothing is accepted, fixed, or merged here.'));
  const attentionList = document.createElement('div'); attentionList.className = 'overview-attention-list';
  if (!tasksAvailable) {
    const item = document.createElement('article'); item.className = 'overview-attention-item'; item.dataset.tone = 'problem';
    const copy = document.createElement('div'); const label = document.createElement('strong'); label.textContent = 'Task status unavailable — needs attention';
    const detail = document.createElement('p'); detail.textContent = 'Studio could not read the saved task projection and will not present it as clear or empty.';
    copy.append(label, detail); const open = document.createElement('button'); open.type = 'button'; open.className = 'secondary'; open.dataset.overviewOpen = 'tasks'; open.textContent = 'Open task overview';
    item.append(copy, open); attentionList.append(item);
  }
  for (const { entry, attention: task } of taskAttention) {
    const item = document.createElement('article'); item.className = 'overview-attention-item'; item.dataset.tone = task.kind === 'CONFLICT' ? 'problem' : 'attention';
    const copy = document.createElement('div');
    const label = document.createElement('strong'); label.textContent = `${task.label}: ${entry.task.title}`;
    const detail = document.createElement('p'); detail.textContent = task.summary; copy.append(label, detail);
    const open = document.createElement('button'); open.type = 'button'; open.className = 'secondary'; open.dataset.overviewOpen = 'tasks'; open.textContent = 'Open task overview';
    item.append(copy, open); attentionList.append(item);
  }
  for (const { entry, projection } of roomAttention) {
    const item = document.createElement('article'); item.className = 'overview-attention-item'; item.dataset.tone = 'problem';
    const copy = document.createElement('div'); const label = document.createElement('strong');
    const detail = document.createElement('p');
    if (projection.state === 'AVAILABLE') {
      label.textContent = `${projection.errors.length} saved room error${projection.errors.length === 1 ? '' : 's'}: ${projection.head.displayName}`;
      detail.textContent = `Exact saved room v${projection.head.version} needs correction before validation. Open its persisted findings for the next steps.`;
    } else {
      label.textContent = `Saved room status unavailable: ${entry.roomVariantId}`;
      detail.textContent = 'The exact referenced room head is unavailable. Studio will not present this room as clear.';
    }
    copy.append(label, detail);
    item.append(copy);
    if (projection.state === 'AVAILABLE') {
      const open = document.createElement('button'); open.type = 'button'; open.className = 'secondary'; open.dataset.overviewOpen = 'room-findings'; open.dataset.roomVariantId = entry.roomVariantId;
      if (projection.errors[0]) open.dataset.findingId = projection.errors[0].findingId;
      open.textContent = 'Open saved findings'; item.append(open);
    }
    attentionList.append(item);
  }
  if (!attentionList.children.length) {
    const clear = document.createElement('p'); clear.className = 'overview-attention-clear'; clear.textContent = 'No saved task action or exact-head room error currently needs attention.'; attentionList.append(clear);
  }
  attention.append(attentionList); fragment.append(attention, sectionHeading('Production board', 'See what is ready, what needs attention, and which people or agents changed the project.'));
  const grid = document.createElement('div');
  grid.className = 'card-grid';
  grid.append(
    card('How sources were created', 'Ready', 'Prompts, seeds, models, and source files are kept so an image can be understood, recreated, or revised later.'),
    card('Image slices and reusable assets', 'Foundation', 'A saved image crop becomes an asset only after its purpose and placement rules have been defined.'),
    card(
      'Agent permissions',
      activeGrants.length ? 'Granted' : 'Human only',
      activeGrants.length
        ? `${activeGrants.length} agent task permission set(s) are active and can be withdrawn.`
        : 'No agent currently has permission to change this project.',
      visibleGrant ? [
        ['Agent', visibleGrant.agentId],
        ['Task', visibleGrant.taskId],
        ['Scopes', visibleGrant.scopes.join(', ')],
        ['Revoked', visibleGrant.revokedAt || 'no'],
        ['Expires', visibleGrant.expiresAt || 'session policy'],
      ] : [],
    ),
    card(
      'Validation summary',
      snapshot.assets.every((asset) => snapshot.sources.some((source) => source.id === asset.sourceId)) ? 'Consistent' : 'Blocked',
      'Foundation checks stable IDs, source references, crop bounds shape, artifact URIs, authorization, and revision consistency.',
      [['Domain invariants', 'enforced'], ['Level compiler', 'not connected in C1A']],
    ),
    card('Atlas preview jobs', 'Checkpoint 2B', 'Approved PNG slicing runs as a durable job with progress, cancellation, bounded retry, explicit commit, and explicit discard.', [
      ['Implemented', 'atlas preview only'], ['Not included', 'generation, validation, export'],
    ]),
    card('Room authoring', snapshot.roomLibrary ? 'Checkpoint 3' : 'Ready', 'Build rooms and hallways from exact asset versions, define entrances and exits, and keep every saved version available.'),
    card('MCP transport', 'Official 2026-07-28', 'Local stdio uses private host pairing and the same semantic command core as this visual shell.'),
  );
  if (snapshot.assetLibrary) grid.append(card(
    'V2 asset library',
    v2Assets ? 'Slice-bound' : 'Ready for proposals',
    'Each asset version keeps its usage rules, validation results, and the exact saved image slice it uses.',
    [['V2 heads', v2Assets], ['Pending owner reviews', pendingProposals]],
  ));
  fragment.append(grid);
  fragment.append(sectionHeading('User control lab', 'Run these fixed semantic actions in order; no generic mutation endpoint is exposed.'));
  const controls = document.createElement('section');
  controls.className = 'control-lab';
  const actions = [
    ['idempotent-retry', '2 · Retry idempotently'],
    ['stale-write', '3 · Submit stale write'],
    ['revoke-grant', '4 · Revoke agent grant'],
    ['post-revoke-attempt', '5 · Try agent after revoke'],
  ];
  const buttonRow = document.createElement('div');
  buttonRow.className = 'control-buttons';
  for (const [action, label] of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.dataset.demoAction = action;
    button.textContent = label;
    button.disabled = state.sourceMutationPending;
    buttonRow.append(button);
  }
  const result = document.createElement('pre');
  result.className = `control-result ${state.labResult?.ok === false ? 'denied' : ''}`;
  result.textContent = state.labResult
    ? `${state.labResult.action}\n${state.labResult.code}: ${state.labResult.message}`
    : '1 · First use “Create / load demo” in the top bar. Results appear here.';
  controls.append(buttonRow, result);
  fragment.append(controls);
  return fragment;
}

function renderV2AssetCard(asset) {
  const display = sliceDisplay(asset.sliceBinding);
  const article = document.createElement('article');
  article.className = 'card asset-card asset-v2-card';
  article.dataset.assetId = asset.assetId;
  if (state.assetUi.selectedAssetId === asset.assetId) article.dataset.selected = 'true';
  article.append(usefulAssetPreview(asset));
  const headingRow = document.createElement('div'); headingRow.className = 'asset-card-heading';
  const headingCopy = document.createElement('div');
  const badge = document.createElement('span'); badge.className = 'tag'; badge.textContent = `${asset.kind} · V2`;
  const heading = document.createElement('h3'); heading.textContent = asset.name;
  const lifecycle = document.createElement('span'); lifecycle.className = 'status-pill'; lifecycle.textContent = asset.lifecycle;
  headingCopy.append(badge, heading); headingRow.append(headingCopy, lifecycle); article.append(headingRow);

  const tags = document.createElement('p'); tags.className = 'asset-tags';
  tags.textContent = compactValues(asset.metadata?.tags, 'No tags'); article.append(tags);
  const properties = document.createElement('dl'); properties.className = 'property-list asset-summary';
  for (const [label, value] of [
    ['Version', `asset v${asset.assetVersion} · metadata v${asset.metadataVersion}`],
    ['Placement', placementSummary(asset.metadata)],
    ['Connectivity', connectivitySummary(asset.metadata)],
    ['Collision', collisionSummary(asset.metadata)],
    ['Navigation', asset.metadata?.navigation?.effect ?? 'missing'],
    ['Runtime', asset.metadata?.runtimeEligible === true ? 'eligible' : asset.metadata?.runtimeEligible === false ? 'not eligible' : 'missing'],
    ['Findings', findingSummary(asset.findings)],
  ]) {
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = value;
    properties.append(term, description);
  }
  article.append(properties);

  const provenance = document.createElement('section'); provenance.className = 'asset-provenance';
  const provenanceHeading = document.createElement('strong');
  provenanceHeading.textContent = `${display.label} · ${display.atlasName}`;
  provenance.append(
    provenanceHeading,
    copyableCanonical('Canonical slice ID', asset.sliceBinding?.sliceId, `copy-asset-slice-${asset.assetId}`),
    copyableCanonical('Asset ID', asset.assetId, `copy-asset-id-${asset.assetId}`),
  );
  const lineage = document.createElement('p');
  lineage.textContent = [
    `slice v${asset.sliceBinding?.sliceVersion ?? '—'}`,
    `source ${asset.sliceBinding?.sourceId ?? '—'}`,
    `atlas ${asset.sliceBinding?.atlasId ?? '—'}`,
    `rect ${asset.sliceBinding?.rectangleId ?? '—'}`,
    asset.sliceBinding?.rectangle
      ? `${asset.sliceBinding.rectangle.width}×${asset.sliceBinding.rectangle.height} at ${asset.sliceBinding.rectangle.x}, ${asset.sliceBinding.rectangle.y}`
      : 'rectangle unavailable',
    `committed r${asset.sliceBinding?.committedRevision ?? '—'}`,
  ].join(' · ');
  const digest = document.createElement('code'); digest.className = 'digest';
  digest.textContent = `sha256:${asset.sliceBinding?.digest ?? 'missing'}`;
  const proposal = document.createElement('small');
  proposal.textContent = asset.proposal
    ? `Proposal ${asset.proposal.proposalId} / ${asset.proposal.itemId} · decision r${asset.proposal.decisionRevision} · applied r${asset.proposal.appliedRevision}`
    : 'Saved directly by the project owner.';
  provenance.append(lineage, digest, proposal);
  const provenanceDetails = document.createElement('details'); provenanceDetails.className = 'asset-technical-details';
  const provenanceSummary = document.createElement('summary'); provenanceSummary.textContent = 'Technical details';
  provenanceDetails.append(provenanceSummary, provenance); article.append(provenanceDetails);

  const findingDetails = document.createElement('details');
  const findingSummaryElement = document.createElement('summary');
  findingSummaryElement.textContent = `Validation · ${findingSummary(asset.findings)}`;
  findingDetails.append(findingSummaryElement, findingsList(asset.findings)); article.append(findingDetails);

  const actions = document.createElement('div'); actions.className = 'asset-card-actions';
  const inspect = document.createElement('button'); inspect.type = 'button'; inspect.className = 'secondary';
  inspect.textContent = state.assetUi.selectedAssetId === asset.assetId ? 'Selected' : 'Inspect';
  inspect.dataset.selectAsset = asset.assetId; inspect.dataset.assetFocusKey = `select-asset-${asset.assetId}`;
  actions.append(inspect);
  const nextLifecycle = {
    DRAFT: 'METADATA_COMPLETE', METADATA_COMPLETE: 'VALIDATED', VALIDATED: 'FINAL',
  }[asset.lifecycle];
  if (nextLifecycle) {
    const warnings = (asset.findings ?? []).filter(({ severity }) => severity === 'WARNING');
    if (nextLifecycle === 'FINAL' && warnings.length) {
      const warningBox = document.createElement('fieldset'); warningBox.className = 'warning-dispositions';
      const legend = document.createElement('legend'); legend.textContent = 'Explicit warning disposition'; warningBox.append(legend);
      for (const finding of warnings) {
        const label = document.createElement('label');
        const input = document.createElement('input'); input.type = 'checkbox';
        input.dataset.warningDisposition = finding.findingId; input.dataset.assetId = asset.assetId;
        input.dataset.assetFocusKey = `warning-${asset.assetId}-${finding.findingId}`;
        input.checked = asset.warningDispositions?.includes(finding.findingId) ?? false;
        label.append(input, document.createTextNode(` Accept ${finding.ruleId}`)); warningBox.append(label);
      }
      article.append(warningBox);
    }
    const promote = document.createElement('button'); promote.type = 'button';
    promote.textContent = nextLifecycle === 'FINAL' ? 'Finalize asset' : `Advance to ${nextLifecycle.replace('_', ' ')}`;
    promote.dataset.assetLifecycle = asset.assetId; promote.dataset.targetLifecycle = nextLifecycle;
    promote.dataset.assetVersion = String(asset.assetVersion);
    promote.dataset.metadataVersion = String(asset.metadataVersion);
    promote.dataset.assetFocusKey = `lifecycle-${asset.assetId}`;
    promote.disabled = state.assetMutationPending;
    actions.append(promote);
  }
  article.append(actions);
  return article;
}

function proposalDiffRows(item) {
  const current = currentAssetLibrary().assets.find(({ assetId }) => assetId === item.assetId) ?? null;
  const proposedSpan = item.metadata?.spanTiles
    ? `${item.metadata.spanTiles.width}×${item.metadata.spanTiles.height}` : 'missing';
  const rows = [
    ['Asset', current ? `${current.name} · v${item.expectedAssetVersion}` : 'Absent', `${item.name} · ${item.operation}`],
    ['Kind', current?.kind ?? '—', item.kind],
    ['Slice', current ? `${sliceDisplay(current.sliceBinding).label} · v${current.sliceBinding?.sliceVersion}` : '—', `${sliceDisplay(item.sliceBinding).label} · v${item.sliceBinding?.sliceVersion ?? item.expectedSliceVersion}`],
    ['Tags', compactValues(current?.metadata?.tags), compactValues(item.metadata?.tags)],
    ['Footprint', current?.metadata?.spanTiles ? `${current.metadata.spanTiles.width}×${current.metadata.spanTiles.height}` : '—', proposedSpan],
    ['Placement', current ? placementSummary(current.metadata) : '—', placementSummary(item.metadata)],
    ['Connectivity', current ? connectivitySummary(current.metadata) : '—', connectivitySummary(item.metadata)],
    ['Collision', current ? collisionSummary(current.metadata) : '—', collisionSummary(item.metadata)],
    ['Navigation', current?.metadata?.navigation?.effect ?? '—', item.metadata?.navigation?.effect ?? 'missing'],
    ['Runtime', current?.metadata?.runtimeEligible === true ? 'eligible' : current?.metadata?.runtimeEligible === false ? 'not eligible' : '—', item.metadata?.runtimeEligible === true ? 'eligible' : item.metadata?.runtimeEligible === false ? 'not eligible' : 'missing'],
  ];
  const table = document.createElement('table'); table.className = 'proposal-diff';
  const head = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const value of ['Field', 'Current', 'Proposed']) {
    const cell = document.createElement('th'); cell.scope = 'col'; cell.textContent = value; headRow.append(cell);
  }
  head.append(headRow); table.append(head);
  const body = document.createElement('tbody');
  for (const row of rows) {
    const rowElement = document.createElement('tr');
    row.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      if (index === 0) cell.scope = 'row'; cell.textContent = value; rowElement.append(cell);
    });
    body.append(rowElement);
  }
  table.append(body); return table;
}

function decisionDraft(proposal, item) {
  state.assetUi.decisionDrafts[proposal.proposalId] ??= {};
  state.assetUi.decisionDrafts[proposal.proposalId][item.itemId] ??= {
    disposition: item.decision?.disposition ?? 'ACCEPTED',
    reason: item.decision?.reason ?? '',
  };
  return state.assetUi.decisionDrafts[proposal.proposalId][item.itemId];
}

function renderProposalItem(proposal, item, index) {
  const display = sliceDisplay(item.sliceBinding);
  const article = document.createElement('article'); article.className = 'proposal-item';
  article.dataset.proposalItem = item.itemId;
  article.dataset.proposalRejectionReason = item.decision?.reason ?? decisionDraft(proposal, item).reason;
  const headingRow = document.createElement('div'); headingRow.className = 'proposal-item-heading';
  const heading = document.createElement('h4'); heading.textContent = `${index + 1}. ${item.name}`;
  const disposition = document.createElement('span'); disposition.className = 'status-pill';
  disposition.textContent = item.decision?.disposition ?? 'PENDING'; headingRow.append(heading, disposition);
  const preview = usefulAssetPreview(item, { previewKey: `${proposal.proposalId}:${item.itemId}` });
  article.append(headingRow, preview);
  const inspectChange = document.createElement('button'); inspectChange.type = 'button'; inspectChange.className = 'secondary'; inspectChange.textContent = 'Details'; inspectChange.dataset.libraryNativeProposal = proposal.proposalId; inspectChange.dataset.libraryNativeItem = item.itemId; inspectChange.dataset.assetFocusKey = `native-proposal-details-${item.itemId}`; inspectChange.disabled = state.assetMutationPending; article.append(inspectChange);
  const identity = document.createElement('div'); identity.className = 'proposal-identity';
  const primary = document.createElement('strong'); primary.textContent = `${display.label} · ${item.kind}`;
  identity.append(
    primary,
    copyableCanonical('Canonical slice ID', item.sliceBinding?.sliceId ?? item.sliceId, `proposal-slice-${proposal.proposalId}-${item.itemId}`),
    copyableCanonical('Proposed asset ID', item.assetId, `proposal-asset-${proposal.proposalId}-${item.itemId}`),
  );
  const provenance = document.createElement('small');
  provenance.textContent = `${display.atlasName} · slice v${item.sliceBinding?.sliceVersion ?? item.expectedSliceVersion} · committed r${item.sliceBinding?.committedRevision ?? '—'} · sha256:${item.sliceBinding?.digest ?? 'unresolved'}`;
  identity.append(provenance);
  const identityDetails = document.createElement('details'); identityDetails.className = 'asset-technical-details';
  const identitySummary = document.createElement('summary'); identitySummary.textContent = 'Technical details'; identityDetails.append(identitySummary, identity);
  article.append(identityDetails, proposalDiffRows(item));

  const findings = document.createElement('details'); findings.open = (item.findings ?? []).length > 0;
  const findingsSummary = document.createElement('summary');
  findingsSummary.textContent = `Deterministic findings · ${findingSummary(item.findings)}`;
  findings.append(findingsSummary, findingsList(item.findings)); article.append(findings);

  if (proposal.state === 'PENDING') {
    const draft = decisionDraft(proposal, item);
    if (preview.dataset.previewStatus === 'UNAVAILABLE' && draft.disposition === 'ACCEPTED') draft.disposition = 'REJECTED';
    const controls = document.createElement('div'); controls.className = 'proposal-decision-fields';
    const select = document.createElement('select');
    select.dataset.proposalDisposition = item.itemId;
    select.dataset.proposalId = proposal.proposalId;
    select.dataset.assetFocusKey = `proposal-disposition-${item.itemId}`;
    select.setAttribute('aria-label', `Decision for ${item.name}`);
    for (const [value, label] of [['ACCEPTED', 'Accept'], ['REJECTED', 'Reject']]) {
      const option = document.createElement('option'); option.value = value; option.textContent = label; select.append(option);
    }
    if (preview.dataset.previewReady !== 'true') select.querySelector('option[value="ACCEPTED"]').disabled = true;
    select.value = draft.disposition;
    const reason = document.createElement('textarea'); reason.rows = 2; reason.maxLength = 2000;
    reason.placeholder = 'Rejection reason (required when rejected)';
    reason.dataset.proposalReason = item.itemId; reason.dataset.proposalId = proposal.proposalId;
    reason.dataset.assetFocusKey = `proposal-reason-${item.itemId}`;
    reason.setAttribute('aria-label', `Rejection reason for ${item.name}`);
    reason.value = draft.reason; reason.hidden = draft.disposition !== 'REJECTED';
    select.disabled = state.assetMutationPending; reason.disabled = state.assetMutationPending;
    controls.append(select, reason); article.append(controls);
  } else if (item.decision) {
    const decision = document.createElement('p'); decision.className = 'proposal-decision-record';
    decision.textContent = item.decision.disposition === 'REJECTED'
      ? `Rejected: ${item.decision.reason}`
      : `Accepted · decision revision ${item.decision.decisionRevision}`;
    article.append(decision);
  }
  return article;
}

function renderProposalReview(proposals) {
  const section = document.createElement('section'); section.className = 'proposal-review';
  section.append(sectionHeading('Proposal review', 'Inspect every ordered item and record one complete owner decision vector before applying the accepted subset.'));
  if (!proposals.length) {
    section.append(emptyState('No V2 proposals', 'A bounded agent proposal will remain durable and inspectable here.'));
    return section;
  }
  const selectedExists = proposals.some(({ proposalId }) => proposalId === state.assetUi.selectedProposalId);
  if (!selectedExists) state.assetUi.selectedProposalId = proposals.find(({ state: proposalState }) => proposalState === 'PENDING')?.proposalId ?? proposals.at(-1).proposalId;
  const selectorLabel = document.createElement('label'); selectorLabel.className = 'proposal-selector';
  const selectorCopy = document.createElement('span'); selectorCopy.textContent = 'Proposal';
  const selector = document.createElement('select'); selector.dataset.proposalSelect = '';
  selector.dataset.assetFocusKey = 'proposal-select';
  for (const proposal of proposals) {
    const option = document.createElement('option'); option.value = proposal.proposalId;
    option.textContent = `${proposal.proposalId} · ${proposal.state} · ${proposal.items.length} items`;
    selector.append(option);
  }
  selector.value = state.assetUi.selectedProposalId; selector.disabled = state.assetMutationPending;
  selectorLabel.append(selectorCopy, selector); section.append(selectorLabel);
  const proposal = proposals.find(({ proposalId }) => proposalId === state.assetUi.selectedProposalId);
  if (!proposal) return section;
  section.dataset.assetProposal = proposal.proposalId;
  section.dataset.proposalState = proposal.state;
  if (!state.assetUi.dirty && (
    state.assetUi.decisionContext?.projectId !== state.project?.projectId
      || state.assetUi.decisionContext?.proposalId !== proposal.proposalId
      || state.assetUi.decisionContext?.proposalVersion !== proposal.proposalVersion
  )) {
    state.assetUi.decisionContext = {
      projectId: state.project.projectId,
      proposalId: proposal.proposalId,
      proposalVersion: proposal.proposalVersion,
    };
  }

  const header = document.createElement('div'); header.className = 'proposal-header';
  const copy = document.createElement('div');
  const heading = document.createElement('h3'); heading.textContent = proposal.proposalId;
  const detail = document.createElement('p');
  detail.textContent = `Version ${proposal.proposalVersion} · ${proposal.state} · submitted revision ${proposal.submittedRevision} · ${proposal.items.length}/64 items`;
  copy.append(heading, detail); header.append(copy);
  const statePill = document.createElement('span'); statePill.className = 'status-pill'; statePill.textContent = proposal.state;
  header.append(statePill); section.append(header);
  if (state.assetUi.conflict?.proposalId === proposal.proposalId) {
    const conflict = document.createElement('div'); conflict.className = 'asset-conflict'; conflict.setAttribute('role', 'alert');
    const message = document.createElement('strong'); message.textContent = 'External revision conflict';
    const detailMessage = document.createElement('span'); detailMessage.textContent = state.assetUi.conflict.message;
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'secondary';
    reset.textContent = 'Reload authoritative proposal'; reset.dataset.resetProposalDraft = proposal.proposalId;
    reset.dataset.assetFocusKey = 'reset-proposal-draft';
    conflict.append(message, detailMessage, reset); section.append(conflict);
  }
  const items = document.createElement('div'); items.className = 'proposal-items'; items.dataset.assetScroll = 'proposal-items';
  proposal.items.forEach((item, index) => items.append(renderProposalItem(proposal, item, index)));
  section.append(items);

  const actions = document.createElement('div'); actions.className = 'proposal-actions';
  if (proposal.state === 'PENDING') {
    const decide = document.createElement('button'); decide.type = 'button'; decide.dataset.proposalDecision = proposal.proposalId;
    decide.dataset.proposalVersion = String(proposal.proposalVersion); decide.dataset.assetFocusKey = 'proposal-decision';
    decide.textContent = 'Record complete decision';
    decide.disabled = state.assetMutationPending || state.assetUi.conflict?.proposalId === proposal.proposalId;
    actions.append(decide);
    const draftStatus = document.createElement('small');
    draftStatus.textContent = state.assetUi.dirty ? 'Unsaved decision draft · preserved during refresh' : 'Every item must be covered.';
    actions.append(draftStatus);
  } else if (proposal.state === 'DECIDED') {
    const accepted = proposal.items.filter((item) => item.decision?.disposition === 'ACCEPTED').length;
    const apply = document.createElement('button'); apply.type = 'button'; apply.dataset.proposalApply = proposal.proposalId;
    apply.dataset.proposalVersion = String(proposal.proposalVersion); apply.dataset.assetFocusKey = 'proposal-apply';
    apply.textContent = `Apply accepted subset (${accepted})`;
    apply.disabled = state.assetMutationPending || state.assetUi.conflict?.proposalId === proposal.proposalId;
    actions.append(apply);
  } else {
    const result = document.createElement('strong');
    const accepted = proposal.items.filter((item) => item.decision?.disposition === 'ACCEPTED').length;
    const rejected = proposal.items.length - accepted;
    result.textContent = `Applied ${accepted} accepted item${accepted === 1 ? '' : 's'}; ${rejected} rejected item${rejected === 1 ? '' : 's'} remains inspectable.`;
    actions.append(result);
  }
  section.append(actions); return section;
}

function createAssetFromSliceButton(slice) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
  button.textContent = 'Create asset from this slice'; button.dataset.createAssetSlice = slice.sliceId;
  button.dataset.sliceVersion = String(slice.version);
  button.disabled = state.uiMode === 'remote' || state.assetMutationPending || state.cutterPending;
  return button;
}

const libraryUi = createLibraryUiState();
const libraryDetails = new Map();
const libraryPreviewRecords = new Map();
const libraryNativeContexts = new Map();
const libraryExternalOrigins = new Map();
const libraryCardObservers = new Set();
const libraryRetiredPreviewUrls = new Set();
const sharedReviewControllers = new Map();
const legacyReviewFallbacks = new Map();
let libraryReadGeneration = 0;
let libraryRenderQueued = false;

function libraryHasEditor() { return Boolean(activeAssetEditor || activeAssemblyEditor || activeAnimationEditor || activeEmbeddedAssetEditor || activeAnimationCut); }
function libraryRouteIdentity() { return `${state.project?.projectId ?? ''}:${libraryRouteKey(libraryUi.route)}`; }
function libraryFocusToken(node) {
  if (!node) return null;
  for (const attribute of ['data-asset-focus-key', 'data-library-focus', 'data-assembly-review-focus', 'data-animation-review-focus', 'data-review-focus', 'data-activity-inspect', 'data-activity-current-review']) {
    if (node.hasAttribute?.(attribute)) return { attribute, value: node.getAttribute(attribute) };
  }
  return null;
}
function libraryDomSnapshot() {
  const active = document.activeElement;
  return { projectId: state.project?.projectId, workspace: state.workspace, page: { x: window.scrollX, y: window.scrollY }, focus: libraryFocusToken(active),
    selection: typeof active?.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null,
    disclosures: [...elements['workspace-content'].querySelectorAll('[data-review-disclosure], [data-activity-disclosure], [data-legacy-review-history]')].map(node => { const attribute = ['data-review-disclosure','data-activity-disclosure','data-legacy-review-history'].find(key => node.hasAttribute(key)); return { attribute, value: node.getAttribute(attribute), open: node.open }; }),
    scroll: [...elements['workspace-content'].querySelectorAll('[data-asset-scroll], [data-library-scroll], [data-assembly-review-scroll], [data-animation-scroll], [data-review-scroll]')].map(node => {
      const attribute = ['data-asset-scroll', 'data-library-scroll', 'data-assembly-review-scroll', 'data-animation-scroll', 'data-review-scroll'].find(name => node.hasAttribute(name));
      return { attribute, value: node.getAttribute(attribute), left: node.scrollLeft, top: node.scrollTop };
    }) };
}
function captureLibraryDom() {
  if (state.workspace !== 'assets' || libraryHasEditor() || elements['workspace-content'].dataset.libraryRoute !== libraryRouteIdentity()) return;
  libraryUi.domSnapshots[libraryRouteKey(libraryUi.route)] = libraryDomSnapshot();
}
function restoreLibrarySnapshot(saved, expected = libraryRouteIdentity()) {
  if (!saved || saved.projectId !== state.project?.projectId) return;
  requestAnimationFrame(() => {
    if (libraryHasEditor() || saved.projectId !== state.project?.projectId || (state.workspace === 'assets' && expected !== libraryRouteIdentity())) return;
    for (const disclosure of saved.disclosures ?? []) for (const node of elements['workspace-content'].querySelectorAll(`[${disclosure.attribute ?? 'data-review-disclosure'}]`)) if (node.getAttribute(disclosure.attribute ?? 'data-review-disclosure') === (disclosure.value ?? disclosure.key)) node.open = disclosure.open;
    for (const record of saved.scroll ?? []) for (const node of elements['workspace-content'].querySelectorAll(`[${record.attribute}]`)) {
      if (node.getAttribute(record.attribute) === record.value) { node.scrollLeft = record.left; node.scrollTop = record.top; }
    }
    const focus = saved.focus && [...elements['workspace-content'].querySelectorAll(`[${saved.focus.attribute}]`)].find(node => node.getAttribute(saved.focus.attribute) === saved.focus.value);
    focus?.focus({ preventScroll: true });
    if (saved.selection && typeof focus?.setSelectionRange === 'function') focus.setSelectionRange(...saved.selection);
    window.scrollTo(saved.page?.x ?? 0, saved.page?.y ?? 0);
  });
}
function libraryRestoreCurrent() { restoreLibrarySnapshot(libraryUi.domSnapshots[libraryRouteKey(libraryUi.route)]); }
function libraryOrigin() { captureLibraryDom(); return state.workspace === 'assets' ? { route: structuredClone(libraryUi.route), dom: libraryDomSnapshot() } : null; }
function editorReturnLabel() {
  if (state.workspace === 'sources') {
    if (state.cutter) return state.cutter.view === 'outputs' ? 'Back to View Output' : state.cutter.view === 'detail' ? 'Back to output image' : 'Back to Cut images';
    return state.sourcesUi.tab === 'workbench' ? 'Back to Image Workbench' : 'Back to Source Images';
  }
  return libraryUi.route.view === 'detail' ? 'Back to details' : 'Back to Library';
}
function libraryRestoreOrigin(saved, editorState) {
  if (!saved || saved.dom?.projectId !== state.project?.projectId) return false;
  libraryUi.route = structuredClone(saved.route);
  if (editorState && libraryUi.route.view === 'detail' && libraryUi.route.pin?.assetId === editorState.context?.assetId) {
    const current = libraryInventory(state.project.snapshot).find(entry => entry.contentKind === libraryUi.route.pin.contentKind && entry.asset.assetId === libraryUi.route.pin.assetId);
    if (current && current.asset.assetVersion === editorState.context.assetVersion && current.asset.metadataVersion === editorState.context.metadataVersion) {
      libraryUi.route = { view: 'detail', pin: current.pin }; librarySetDetail(libraryRouteKey(libraryUi.route), { entry: structuredClone(current), record: structuredClone(current.asset) });
    }
  }
  libraryUi.domSnapshots[libraryRouteKey(libraryUi.route)] = saved.dom;
  return true;
}
function libraryNavigationAllowed() {
  if (state.assetMutationPending || state.sourceMutationPending || state.cutterPending || libraryHasEditor()) return false;
  return [...assemblyReviewControllers.values(), ...animationReviewControllers.values(), ...sharedReviewControllers.values()].every(controller => controller.requestLeave());
}
function goLibrary(route, { readonlyDetour = false } = {}) {
  if (!state.project || libraryHasEditor() || state.assetMutationPending || (!readonlyDetour && !libraryNavigationAllowed())) { showToast('Finish or reconcile the pending edit before navigating.'); return; }
  const dom = libraryDomSnapshot(), previousWorkspace = state.workspace;
  const ownsLibraryDom = previousWorkspace === 'assets' && elements['workspace-content'].dataset.libraryRoute === libraryRouteIdentity();
  captureLibraryDom(); libraryNavigate(libraryUi, route, { domSnapshot: ownsLibraryDom ? dom : null });
  if (previousWorkspace !== 'assets') libraryExternalOrigins.set(libraryRouteKey(route), dom);
  libraryReadGeneration += 1;
  cancelPinnedAssetsOnWorkspaceExit('assets'); state.workspace = 'assets'; history.replaceState(null, '', '#assets');
  renderWorkspace(); libraryRestoreCurrent();
}
function clearResolvedLibraryWarning() {
  if (elements.toast.textContent !== 'Resolve the pending request before leaving.') return;
  clearTimeout(showToast.timeout); elements.toast.classList.remove('visible'); elements.toast.textContent = '';
}
function libraryBackToPrevious() {
  if (!libraryNavigationAllowed()) { showToast('Resolve the pending request before leaving.'); return; }
  clearResolvedLibraryWarning();
  captureLibraryDom();
  const leaving = libraryUi.route, dom = libraryExternalOrigins.get(libraryRouteKey(leaving));
  libraryExternalOrigins.delete(libraryRouteKey(leaving));
  const previous = libraryBack(libraryUi);
  libraryReadGeneration += 1;
  if (dom?.workspace && dom.workspace !== 'assets') { state.workspace = dom.workspace; history.replaceState(null, '', `#${state.workspace}`); renderWorkspace(); restoreLibrarySnapshot(dom); return; }
  if (!previous) libraryUi.route = { view: 'list', tab: libraryUi.tab };
  renderWorkspace(); libraryRestoreCurrent();
}
function libraryAllGroups() {
  const groups = libraryReviewGroups(state.project?.snapshot);
  for (const [contentKind, controllers] of [['assembly', assemblyReviewControllers], ['animation', animationReviewControllers]]) for (const controller of controllers.values()) {
    const review = controller.getState(); if (review.projectId !== state.project?.projectId || !['saving', 'uncertain'].includes(review.status)) continue;
    const existing = groups.find(group => group.contentKind === contentKind && group.proposalId === review.proposal.proposalId);
    if (existing) { existing.pending = true; existing.status = review.status === 'uncertain' ? 'OUTCOME_UNCONFIRMED' : 'SAVING'; }
  }
  for (const controller of new Set(sharedReviewControllers.values())) { const value = controller.getState(); if (value.projectId !== state.project?.projectId || !value.intent) continue; const group = groups.find(group => group.proposalId === value.reviewId || group.proposalId === value.legacySource?.proposalId); if (group) { group.pending = true; group.status = value.phase === 'saving' ? 'SAVING' : 'OUTCOME_UNCONFIRMED'; } }
  return groups;
}
function libraryReleasePreviewUrl(url) {
  if (!url) return;
  const mounted = [...elements['workspace-content'].querySelectorAll('a[data-library-preview-link]')].some(link => link.href === url);
  if (mounted) libraryRetiredPreviewUrls.add(url); else URL.revokeObjectURL(url);
}
function libraryCollectPreviewUrls() {
  const mounted = new Set([...elements['workspace-content'].querySelectorAll('a[data-library-preview-link]')].map(link => link.href));
  for (const url of libraryRetiredPreviewUrls) if (!mounted.has(url)) { URL.revokeObjectURL(url); libraryRetiredPreviewUrls.delete(url); }
}
function libraryPreviewKey(entry) { return `${state.project.projectId}@${state.project.revision}:${entry.contentKind}:${entry.asset.assetId}@${entry.asset.assetVersion}:${entry.asset.metadataVersion}`; }
function queueLibraryRender() {
  if (libraryRenderQueued) return; libraryRenderQueued = true;
  requestAnimationFrame(() => { libraryRenderQueued = false; if (state.workspace === 'assets' && !libraryHasEditor()) renderWorkspace({ preserveAssetDraft: true }); });
}
function libraryLoadPreview(entry, { retry = false } = {}) {
  const key = libraryPreviewKey(entry), previous = libraryPreviewRecords.get(key);
  if (previous && (!retry || previous.status !== 'failed')) return previous;
  const projectId = state.project.projectId, revision = state.project.revision;
  const result = { status: 'loading', record: entry.asset, url: null, error: null }; libraryPreviewRecords.set(key, result);
  const read = entry.contentKind === 'assembly' ? readAssemblyDetail(entry.asset, { retry }) : entry.contentKind === 'animation' ? readAnimationDetail(entry.asset, { retry }) : Promise.resolve(structuredClone(entry.asset));
  result.promise = read.then(record => {
    if (state.project?.projectId !== projectId || state.project.revision !== revision || libraryPreviewRecords.get(key) !== result) return;
    const html = createLibraryPreviewDocument({ entry, record, scene: record.scene, projectId, origin: location.origin });
    result.url = URL.createObjectURL(new Blob([html], { type: 'text/html' })); result.record = record; result.status = 'ready';
  }).catch(error => { result.error = error.message; result.status = 'failed'; }).finally(() => {
    if (state.project?.projectId === projectId && state.project.revision === revision && libraryUi.route.view === 'detail') queueLibraryRender();
  });
  while (libraryPreviewRecords.size > 80) { const oldest = libraryPreviewRecords.keys().next().value; const old = libraryPreviewRecords.get(oldest); if (old.url) libraryReleasePreviewUrl(old.url); libraryPreviewRecords.delete(oldest); }
  return result;
}
function libraryClearReads() { for (const [key, controller] of sharedReviewControllers) if (controller.dispose() !== false) sharedReviewControllers.delete(key); legacyReviewFallbacks.clear(); libraryReadGeneration += 1; for (const record of libraryPreviewRecords.values()) if (record.url) URL.revokeObjectURL(record.url); libraryPreviewRecords.clear(); for (const url of libraryRetiredPreviewUrls) URL.revokeObjectURL(url); libraryRetiredPreviewUrls.clear(); for (const detail of libraryDetails.values()) if (detail.url) URL.revokeObjectURL(detail.url); libraryDetails.clear(); for (const observer of libraryCardObservers) observer.disconnect(); libraryCardObservers.clear(); libraryNativeContexts.clear(); libraryExternalOrigins.clear(); }
function libraryCompactCard(entry) {
  const projectId = state.project.projectId, revision = state.project.revision;
  const cached = libraryPreviewRecords.get(libraryPreviewKey(entry));
  const card = renderLibraryCard({ entry, record: cached?.record ?? entry.asset, scene: cached?.record?.scene, projectId, previewUrl: cached?.url });
  if (cached?.status !== 'ready') queueMicrotask(() => {
    if (!card.isConnected) return;
    const resolve = () => {
      const preview = libraryLoadPreview(entry, { retry: libraryPreviewRecords.get(libraryPreviewKey(entry))?.status === 'failed' });
      void preview.promise?.finally(() => {
        if (!card.isConnected || state.project?.projectId !== projectId || state.project.revision !== revision || preview.status !== 'ready') return;
        const fresh = renderLibraryCard({ entry, record: preview.record, scene: preview.record.scene, projectId, previewUrl: preview.url });
        const oldLink = card.querySelector('[data-library-preview-link]'), nextLink = fresh.querySelector('[data-library-preview-link]');
        const focused = oldLink?.contains(document.activeElement) || oldLink === document.activeElement;
        if (oldLink && nextLink) { oldLink.replaceWith(nextLink); if (focused) nextLink.focus({ preventScroll: true }); }
      });
    };
    if (typeof IntersectionObserver !== 'function') { resolve(); return; }
    const observer = new IntersectionObserver(entries => {
      if (!card.isConnected || state.project?.projectId !== projectId || state.project.revision !== revision) { observer.disconnect(); libraryCardObservers.delete(observer); return; }
      if (!entries.some(value => value.isIntersecting)) return;
      const anchor = card.querySelector('a[data-library-preview-link]');
      const live = libraryPreviewRecords.get(libraryPreviewKey(entry));
      if (anchor?.href && (libraryRetiredPreviewUrls.has(anchor.href) || (live?.status === 'ready' && live.url === anchor.href))) return;
      resolve();
    }, { rootMargin: '180px' });
    libraryCardObservers.add(observer); observer.observe(card);
  });
  return card;
}
function librarySetDetail(key, value) {
  const previous = libraryDetails.get(key);
  if (previous?.url && previous.url !== value.url) libraryReleasePreviewUrl(previous.url);
  libraryDetails.set(key, value);
  return value;
}
function libraryBoundDetails() {
  const keep = new Set([libraryRouteKey(libraryUi.route), ...libraryUi.returnStack.map(libraryRouteKey)]);
  // Preserve the just-opened detail as well as bounded navigation history.
  keep.add([...libraryDetails.keys()].at(-1));
  for (const [key, detail] of libraryDetails) {
    if (libraryDetails.size <= 48) break;
    if (!keep.has(key)) { if (detail.url) libraryReleasePreviewUrl(detail.url); libraryDetails.delete(key); }
  }
}
function libraryOpenSavedDetail(pin) {
  const entry = findLibraryItem(state.project?.snapshot, pin);
  if (!entry) { showToast('That exact saved version is no longer the Library head. Refresh and choose its current entry.'); return; }
  const route = { view: 'detail', pin }; librarySetDetail(libraryRouteKey(route), { entry: structuredClone(entry), record: structuredClone(entry.asset) });
  libraryBoundDetails();
  goLibrary(route);
}
function libraryOpenReviewDetail(contentKind, detail) {
  if (detail.projectId !== state.project?.projectId || !detail.record) return;
  const record = structuredClone({ ...detail.record, ...(detail.scene ? { scene: detail.scene, leafAssets: detail.leafAssets } : {}), ...(detail.frameBindings ? { frameBindings: detail.frameBindings } : {}) });
  const proposed = detail.side === 'proposed';
  const pin = !proposed ? libraryAssetPin(record, contentKind) : null;
  const route = pin ? { view: 'detail', pin } : { view: 'detail', proposed: { contentKind, proposalId: detail.proposalId, proposalVersion: detail.proposalVersion }, assetId: record.assetId, itemId: detail.itemId ?? null };
  const entry = { contentKind, asset: record, pin, sourceNames: [], relatedReviews: [] };
  librarySetDetail(libraryRouteKey(route), { entry, record, proposed: !pin, proposal: { proposalId: detail.proposalId, proposalVersion: detail.proposalVersion }, ready: true });
  libraryBoundDetails();
  goLibrary(route, { readonlyDetour: true });
}
function libraryRenderDetail() {
  const route = libraryUi.route, key = libraryRouteKey(route); let selected = libraryDetails.get(key);
  if (!selected && route.pin) { const entry = findLibraryItem(state.project.snapshot, route.pin); if (entry) { selected = { entry: structuredClone(entry), record: structuredClone(entry.asset) }; librarySetDetail(key, selected); } }
  if (!selected) { const root = document.createElement('section'); root.append(libraryBackButton(), emptyState('Exact content unavailable', 'Return to the Library and choose an available saved version.')); return root; }
  const current = route.pin ? findLibraryItem(state.project.snapshot, route.pin) : null;
  const stale = Boolean(route.pin && !current), preview = selected.ready ? null : libraryLoadPreview(selected.entry);
  const record = preview?.record ?? selected.record;
  if (preview?.status === 'ready') selected.record = record;
  if (selected.ready && !selected.url && !selected.previewError) {
    try { selected.url = URL.createObjectURL(new Blob([createLibraryPreviewDocument({ entry: selected.entry, record, scene: record.scene, projectId: state.project.projectId, origin: location.origin, proposed: selected.proposed })], { type: 'text/html' })); }
    catch (error) { selected.previewError = error.message; }
  }
  const canEdit = !selected.proposed && !stale && state.uiMode === 'local' && !state.assetMutationPending && (selected.entry.contentKind === 'assembly' ? assemblyCanMutate() : selected.entry.contentKind === 'animation' ? animationCanMutate() : true);
  const root = renderLibraryDetail({ entry: selected.entry, record, scene: record.scene, projectId: state.project.projectId, previewUrl: preview?.url ?? selected.url, sourceLabels: selected.entry.sourceNames, pendingGroups: current?.relatedReviews ?? [], canEdit, unavailable: preview?.status === 'failed' ? preview.error : selected.previewError ?? null, proposed: selected.proposed, proposal: selected.proposal, stale, backLabel: libraryBackLabel() });
  root.dataset.libraryDetail = selected.entry.contentKind; root.dataset.assetId = record.assetId;
  if (selected.entry.contentKind === 'image') {
    const controls = root.querySelector('[data-library-detail-controls]') ?? root;
    const identity = document.createElement('details'); identity.className = 'asset-provenance'; const summary = document.createElement('summary'); summary.textContent = 'Exact image and source';
    const label = document.createElement('p'), display = sliceDisplay(record.sliceBinding); label.textContent = `${display.label} · ${display.atlasName}`;
    identity.append(summary, label, copyableCanonical('Asset ID', record.assetId, `library-asset-${record.assetId}`), copyableCanonical('Canonical slice ID', record.sliceBinding?.sliceId, `library-slice-${record.assetId}`)); controls.append(identity);
    controls.append(libraryNativeLifecycleControls(canEdit ? current.asset : record, { canMutate: canEdit }));
  }
  return root;
}
function libraryBackButton() { const b = document.createElement('button'); b.type = 'button'; b.className = 'studio-back-button secondary'; b.dataset.libraryAction = 'back'; b.dataset.assetFocusKey = 'library-back'; b.textContent = libraryBackLabel(); return b; }
function libraryNativeLifecycleControls(asset, { canMutate = false } = {}) {
  const root = document.createElement('details'); root.className = 'library-lifecycle'; const summary = document.createElement('summary'); summary.textContent = `Validation and lifecycle · ${asset.lifecycle ?? 'Proposed'}`; root.append(summary, findingsList(asset.findings));
  const facts = document.createElement('dl'); facts.className = 'property-list';
  for (const [name, value] of [['Placement', placementSummary(asset.metadata)], ['Connectivity', connectivitySummary(asset.metadata)], ['Collision', collisionSummary(asset.metadata)], ['Navigation', asset.metadata?.navigation?.effect ?? 'missing'], ['Runtime metadata', asset.metadata?.runtimeEligible === true ? 'eligible' : asset.metadata?.runtimeEligible === false ? 'not eligible' : 'missing']]) {
    const term = document.createElement('dt'), description = document.createElement('dd'); term.textContent = name; description.textContent = value; facts.append(term, description);
  }
  root.append(facts);
  if (!canMutate) return root;
  const target = { DRAFT: 'METADATA_COMPLETE', METADATA_COMPLETE: 'VALIDATED', VALIDATED: 'FINAL' }[asset.lifecycle]; if (!target) return root;
  if (target === 'FINAL') for (const finding of (asset.findings ?? []).filter(value => value.severity === 'WARNING')) {
    const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.dataset.warningDisposition = finding.findingId; input.dataset.assetId = asset.assetId; input.checked = asset.warningDispositions?.includes(finding.findingId) ?? false; input.dataset.assetFocusKey = `warning-${asset.assetId}-${finding.findingId}`; label.append(input, document.createTextNode(` Accept ${finding.ruleId}`)); root.append(label);
  }
  const b = document.createElement('button'); b.type = 'button'; b.dataset.assetLifecycle = asset.assetId; b.dataset.targetLifecycle = target; b.dataset.assetVersion = asset.assetVersion; b.dataset.metadataVersion = asset.metadataVersion; b.dataset.assetFocusKey = `lifecycle-${asset.assetId}`; b.textContent = target === 'FINAL' ? 'Finalize asset' : `Advance to ${target.replace('_', ' ')}`; b.disabled = state.assetMutationPending; root.append(b); return root;
}
function libraryBackLabel() {
  const external = libraryExternalOrigins.get(libraryRouteKey(libraryUi.route));
  if (external?.workspace === 'activity') return state.activityUi.eventId ? 'Back to event' : 'Back to Activity';
  if (external?.workspace === 'sources') return 'Back to Sources';
  if (external?.workspace === 'tasks') return 'Back to Agent tasks';
  const previous = libraryUi.returnStack.at(-1);
  return previous?.view === 'review' ? 'Back to review' : previous?.view === 'detail' ? 'Back to details' : 'Back to Library';
}
function sharedReviewSupported() { return state.uiMode === 'local' && state.reviewAuthoringSupport === 'AVAILABLE'; }
function sharedLegacySource(route) {
  if (route.contentKind === 'review' || route.readOnly) return null;
  const library = route.contentKind === 'image' ? currentAssetLibrary() : route.contentKind === 'animation' ? currentClipLibrary() : currentAssemblyLibrary();
  const proposal = library.proposals.find(proposal => proposal.proposalId === route.proposalId);
  if (!proposal) return null;
  const status = proposal.state ?? proposal.status;
  if (route.contentKind === 'image' ? status !== 'PENDING' || proposal.items.some(item => item.findings?.some(finding => finding.severity === 'ERROR')) : !['PENDING','CHANGES_REQUESTED'].includes(status)) return null;
  return { contentKind: route.contentKind, proposalId: proposal.proposalId, expectedProposalVersion: proposal.proposalVersion };
}
async function readSharedReview(request, { signal } = {}) {
  const path = `/api/projects/${encodeURIComponent(request.projectId)}`;
  if (request.legacySource) {
    const source = request.legacySource;
    const endpoint = `${path}/legacy-reviews/${encodeURIComponent(source.contentKind)}/${encodeURIComponent(source.proposalId)}/preview`;
    const body = { expectedProposalVersion: source.expectedProposalVersion, includeHistory: true,
      ...(request.selectedItemIds ? { selectedItemIds: request.selectedItemIds } : {}), ...(request.selection ? { selection: request.selection } : {}),
      ...(request.expectedRevision !== undefined ? { expectedRevision: request.expectedRevision } : {}) };
    return api(endpoint, { method: 'POST', signal, headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: JSON.stringify(body) });
  }
  const endpoint = `${path}/reviews/${encodeURIComponent(request.reviewId)}/preview`;
  const { schemaVersion: _schema, projectId: _project, reviewId: _review, ...body } = request;
  return api(endpoint, { method: 'POST', signal, headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: JSON.stringify(body) });
}
function latestLegacyReviewSource(source) {
  if (!source) return null;
  const library = source.contentKind === 'image' ? currentAssetLibrary() : source.contentKind === 'animation' ? currentClipLibrary() : currentAssemblyLibrary();
  const proposal = library.proposals.find(value => value.proposalId === source.proposalId);
  return proposal ? { ...source, expectedProposalVersion: proposal.proposalVersion } : null;
}
function renderSharedReview(route, legacySource = null) {
  const projectId = state.project.projectId, routeKey = libraryRouteKey(route), key = `${projectId}:${routeKey}`;
  let controller = sharedReviewControllers.get(key);
  if (!controller && !route.readOnly) controller = [...new Set(sharedReviewControllers.values())].find(value => {
    const current = value.getState(); return current.projectId === projectId && !current.readOnly && (route.contentKind === 'review' ? current.reviewId === route.proposalId : current.legacySource?.contentKind === legacySource?.contentKind && current.legacySource?.proposalId === legacySource?.proposalId && current.legacySource?.expectedProposalVersion === legacySource?.expectedProposalVersion);
  });
  if (!controller) {
    controller = createReviewController({ context: { projectId, projectRevision: state.project.revision, activeItemId: route.itemId,
      ...(legacySource ? { legacySource } : { reviewId: route.proposalId, reviewVersion: route.proposalVersion }),
      readOnly: route.readOnly === true, canMutate: route.readOnly !== true && sharedReviewSupported() }, host: {
      context: () => ({ projectId: state.project?.projectId, projectRevision: state.project?.revision,
        latestGroup: state.project?.snapshot.reviewLibrary?.groups.find(group => group.reviewId === controller?.getState().reviewId || (controller?.getState().legacySource && group.legacySource?.contentKind === controller.getState().legacySource.contentKind && group.legacySource?.proposalId === controller.getState().legacySource.proposalId)),
        latestLegacySource: latestLegacyReviewSource(controller?.getState().legacySource),
        canMutate: sharedReviewSupported(), readOnly: route.readOnly === true }),
      read: async (request, options) => {
        try { return await readSharedReview(request, options); }
        catch (error) {
          if (legacySource && ['LEGACY_REVIEW_UNSUPPORTED','LEGACY_REVIEW_CONTENT_INVALID','LEGACY_REVIEW_HISTORY_MISSING'].includes(error.code)) {
            legacyReviewFallbacks.set(key, error.message);
            queueMicrotask(() => { if (state.project?.projectId === projectId && libraryRouteKey(libraryUi.route) === routeKey) renderWorkspace(); });
          }
          throw error;
        }
      },
      post: (action, intent, { signal } = {}) => api(`/api/projects/${encodeURIComponent(projectId)}/reviews/${encodeURIComponent(intent.reviewId)}/${action}`,
        { method: 'POST', signal, headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: intent.serialized }),
      onSaved: () => { clearResolvedLibraryWarning(); return loadProject(projectId, { preserveWorkspaceIfUnchanged: true, signal: AbortSignal.timeout(8000), canApply: () => state.project?.projectId === projectId }); },
      onDetails: detail => {
        const current = controller.getState();
        const original = current.legacySource;
        libraryOpenReviewDetail(detail.contentKind, { ...detail, record: detail.resolved ?? detail.record,
          proposalId: detail.reviewVersion > 0 ? detail.reviewId : original?.proposalId,
          proposalVersion: detail.reviewVersion > 0 ? detail.reviewVersion : original?.expectedProposalVersion });
      },
      onBack: libraryBackToPrevious,
      announce: showToast,
      setMutationPending: pending => { state.assetMutationPending = pending; },
    } });
    sharedReviewControllers.set(key, controller);
  } else controller.reconcileContext();
  if (route.itemId) void controller.dispatch('item', route.itemId);
  delete route.itemId;
  const fragment = document.createDocumentFragment();
  fragment.append(libraryBackButton(), controller.element);
  queueMicrotask(() => { if (controller.element.isConnected) controller.afterMount(); });
  return fragment;
}
function libraryRenderReview() {
  const route = libraryUi.route, source = sharedLegacySource(route);
  const sharedKey = `${state.project.projectId}:${libraryRouteKey(route)}`;
  if (sharedReviewSupported() && (route.contentKind === 'review' || source) && !legacyReviewFallbacks.has(sharedKey)) return renderSharedReview(route, source);
  if (route.contentKind === 'review') { const root = document.createElement('section'); root.append(libraryBackButton(), emptyState('Shared Review unavailable', 'This workspace does not currently provide the local shared Review capability.')); return root; }
  const fragment = document.createDocumentFragment(); fragment.append(libraryBackButton());
  if (route.contentKind === 'image') {
    const proposal = currentAssetLibrary().proposals.find(value => value.proposalId === route.proposalId);
    if (!proposal) { fragment.append(emptyState('Review unavailable', 'The requested review is no longer available.')); return fragment; }
    if (state.assetUi.selectedProposalId !== proposal.proposalId) {
      if (state.assetUi.selectedProposalId) libraryNativeContexts.set(state.assetUi.selectedProposalId, { decisionContext: structuredClone(state.assetUi.decisionContext), dirty: state.assetUi.dirty, conflict: structuredClone(state.assetUi.conflict) });
      state.assetUi.selectedProposalId = proposal.proposalId;
      Object.assign(state.assetUi, libraryNativeContexts.get(proposal.proposalId) ?? { decisionContext: null, dirty: false, conflict: null });
    }
    fragment.append(renderProposalReview([proposal]));
  } else if (route.contentKind === 'assembly') fragment.append(renderAssemblyReviews(route.proposalId));
  else fragment.append(renderAnimationReviews(route.proposalId));
  return fragment;
}
function renderLibraryWorkspace(snapshot) {
  for (const observer of libraryCardObservers) observer.disconnect(); libraryCardObservers.clear();
  librarySetProject(libraryUi, state.project.projectId);
  if (libraryUi.route.view === 'detail') return libraryRenderDetail();
  if (libraryUi.route.view === 'review') return libraryRenderReview();
  const fragment = document.createDocumentFragment();
  fragment.append(renderLibraryNavigation({ ui: libraryUi, items: libraryInventory(snapshot), proposedAdditions: libraryProposedAdditions(snapshot), groups: libraryAllGroups(), renderCard: libraryCompactCard, canCreateAssembly: assemblyCanMutate() }));
  if (snapshot.assets?.length) { const legacy = document.createElement('details'), title = document.createElement('summary'); title.textContent = 'Legacy project assets'; legacy.append(title, renderCollection(snapshot.assets, 'assets')); fragment.append(legacy); }
  return fragment;
}
function libraryRefreshListing() {
  if (state.workspace !== 'assets' || libraryHasEditor() || libraryUi.route.view !== 'list') return;
  const old = elements['workspace-content'].querySelector('[data-library-workspace]');
  if (!old) { renderWorkspace({ preserveAssetDraft: true }); return; }
  const active = document.activeElement, selection = typeof active?.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
  const position = { x: window.scrollX, y: window.scrollY }, fields = old.querySelector('[data-library-filters]');
  for (const observer of libraryCardObservers) observer.disconnect(); libraryCardObservers.clear();
  const next = renderLibraryNavigation({ ui: libraryUi, items: libraryInventory(state.project.snapshot), proposedAdditions: libraryProposedAdditions(state.project.snapshot), groups: libraryAllGroups(), renderCard: libraryCompactCard, canCreateAssembly: assemblyCanMutate() });
  if (fields) next.querySelector('[data-library-filters]')?.replaceWith(fields);
  old.replaceWith(next); libraryCollectPreviewUrls();
  if (active?.isConnected) { active.focus({ preventScroll: true }); if (selection && active.setSelectionRange) active.setSelectionRange(...selection); }
  window.scrollTo(position.x, position.y);
}

function libraryHandleClick(event) {
  const control = event.target.closest('[data-library-action]'); if (!control || control.disabled) return;
  const d = control.dataset, action = d.libraryAction;
  if (action === 'preview') { showToast('The full-size preview is loading or unavailable. Open Details for the exact status.'); return; }
  if (action === 'tab') goLibrary({ view: 'list', tab: d.libraryTab });
  else if (action === 'back') libraryBackToPrevious();
  else if (action === 'details') libraryOpenSavedDetail({ contentKind: d.libraryKind, assetId: d.libraryAssetId, assetVersion: Number(d.libraryAssetVersion), metadataVersion: Number(d.libraryMetadataVersion) });
  else if (action === 'review') goLibrary({ view: 'review', contentKind: d.libraryKind, proposalId: d.libraryProposalId, proposalVersion: Number(d.libraryProposalVersion), ...(d.libraryItemId ? { itemId: d.libraryItemId } : {}) });
  else if (action === 'edit') {
    const route = libraryUi.route, entry = route.pin ? findLibraryItem(state.project.snapshot, route.pin) : null;
    if (!entry || !libraryNavigationAllowed()) return;
    if (entry.contentKind === 'assembly') void openAssemblyEditor({ asset: entry.asset, trigger: control });
    else if (entry.contentKind === 'animation') void openAnimationEditor({ asset: entry.asset, trigger: control });
    else openAssetEditor({ asset: entry.asset, trigger: control });
  } else if (action === 'add-from-sources') { captureLibraryDom(); elements['workspace-nav'].querySelector('[data-workspace="sources"]')?.click(); }
  else if (action === 'create-assembly') void openAssemblyEditor({ trigger: control });
  else if (action === 'clear-filters') { Object.assign(libraryUi.filters[libraryUi.tab], { search: '', content: 'all', use: 'all' }); renderWorkspace(); }
}

let activeAnimationEditor = null;
let activeAnimationCut = null;
let animationReturnContext = null;
let animationOpenGeneration = 0;
const animationReads = new Map();
const animationReviewControllers = new Map();
function currentClipLibrary(snapshot = state.project?.snapshot) { return snapshot?.clipLibrary ?? { assets: [], proposals: [] }; }
function animationSupported() { return state.uiMode === 'local' && state.clipAuthoringSupport === 'AVAILABLE'; }
function animationCanMutate() { return animationSupported() && assemblyCanMutate(); }
function animationCurrentContext(editor) { return { projectId: state.project?.projectId, projectRevision: state.project?.revision, asset: currentClipLibrary().assets.find(asset => asset.assetId === editor?.getState().context.assetId) ?? null }; }
const animationPath = projectId => `/api/projects/${encodeURIComponent(projectId)}`;
const animationPost = (path, intent, { signal } = {}) => api(path, { method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: intent.serialized ?? JSON.stringify(intent.payload), signal });
async function readAnimationCut(projectId, pin, { signal } = {}) {
  const result = await api(`${animationPath(projectId)}/slices/${encodeURIComponent(pin.sliceId)}/versions/${pin.sliceVersion}`, { signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(8000)]) });
  if (result.projectId !== projectId || result.binding?.projectId !== projectId || result.binding.sliceId !== pin.sliceId || result.binding.sliceVersion !== pin.sliceVersion) throw new Error('The exact saved cut could not be confirmed.');
  return result;
}
async function resolveAnimationCuts(projectId, pins, options = {}) {
  const result = [];
  // Bound reads while retaining frame order. Shared references are already deduplicated by the editor.
  for (let index = 0; index < pins.length; index += 8) result.push(...await Promise.all(pins.slice(index, index + 8).map(pin => readAnimationCut(projectId, pin, options))));
  return result.map(value => value.binding);
}
function readAnimationDetail(asset, { retry = false } = {}) {
  const projectId = state.project.projectId, revision = state.project.revision, key = `${projectId}@${revision}:${asset.assetId}@${asset.assetVersion}:${asset.metadataVersion}`;
  const old = animationReads.get(key); if (old && (!retry || old.status !== 'failed')) return old.promise;
  const controller = new AbortController(), entry = { controller, status: 'loading', record: null, promise: null };
  entry.promise = api(`${animationPath(projectId)}/clips/${encodeURIComponent(asset.assetId)}?assetVersion=${asset.assetVersion}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) }).then(value => {
    const record = value.assets?.[0];
    if (value.projectId !== projectId || value.revision !== revision || record?.assetId !== asset.assetId || record.assetVersion !== asset.assetVersion || record.metadataVersion !== asset.metadataVersion || !Array.isArray(record.frameBindings)) throw new Error('The saved Animation changed. Refresh and reopen it.');
    entry.status = 'ready'; entry.record = record; return record;
  }).catch(error => { entry.status = 'failed'; throw error; });
  animationReads.set(key, entry);
  while (animationReads.size > 64) { const first = animationReads.keys().next().value; animationReads.get(first).controller.abort(); animationReads.delete(first); }
  return entry.promise;
}
function animationLibraryCard(asset) {
  const projectId = state.project.projectId, revision = state.project.revision, card = renderAnimationCard({ asset, projectId });
  if (animationSupported()) queueMicrotask(() => { if (!card.isConnected) return; void readAnimationDetail(asset).then(record => {
    if (card.isConnected && !card.contains(document.activeElement) && state.project?.projectId === projectId && state.project.revision === revision) card.replaceWith(renderAnimationCard({ asset: record, projectId }));
  }).catch(() => {}); });
  return card;
}
function returnFromAnimation(editor) {
  if (activeAnimationEditor !== editor) return;
  const saved = animationReturnContext; libraryRestoreOrigin(saved?.library, editor.getState()); editor.dispose(); activeAnimationEditor = null; animationReturnContext = null;
  renderWorkspace(); requestAnimationFrame(() => { if (activeAnimationEditor || state.workspace !== saved?.workspace) return; restoreAssetDomState(); if (saved?.library) libraryRestoreCurrent(); else window.scrollTo(saved.x, saved.y); });
}
async function editAnimationCut(editor, { frame, binding, session, clip }) {
  const projectId = editor.getState().context.projectId, revision = editor.getState().context.projectRevision;
  const sourceContext = await readAnimationCut(projectId, frame.slice);
  if (activeAnimationEditor !== editor || state.project?.projectId !== projectId || state.project.revision !== revision || sourceContext.revision !== revision) throw new Error('The project changed. Recheck your retained Animation before editing its cut.');
  return new Promise((resolve) => {
    let cut;
    const mutate = async (path, intent, options) => {
      const receipt = await animationPost(path, intent, options);
      await loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => activeAnimationEditor === editor });
      return receipt;
    };
    cut = createAnimationCutController({ initial: { projectId, projectRevision: revision, frameId: frame.frameId, binding, sourceContext, matchingCount: clip.frames.filter(value => value.slice.sliceId === frame.slice.sliceId).length, session }, host: {
      getContext: () => ({ projectId: state.project?.projectId, projectRevision: state.project?.revision }),
      readCutContext: (pin, options) => readAnimationCut(projectId, pin, options),
      prepareCut: (intent, options) => mutate(`${animationPath(projectId)}/slices/${encodeURIComponent(intent.sliceId)}/revision-preview`, intent, options),
      commitCut: (intent, options) => mutate(`${animationPath(projectId)}/slice-revisions/${encodeURIComponent(intent.jobId)}/commit`, intent, options),
      readJob: (jobId, { signal } = {}) => api(`${animationPath(projectId)}/jobs/${encodeURIComponent(jobId)}`, { signal }),
      ...Object.fromEntries(['cancel', 'retry', 'discard'].map(action => [`${action}Job`, (intent, options) => animationPost(`${animationPath(projectId)}/jobs/${encodeURIComponent(intent.jobId)}/${action}`, intent, options)])),
      setMutationPending: setAssetMutationPending, announce: showToast,
      onBack: result => { if (activeAnimationEditor !== editor || activeAnimationCut !== cut) return; activeAnimationCut = null; cut.dispose(); elements['workspace-content'].replaceChildren(editor.element); resolve(result); },
    } });
    activeAnimationCut = cut; elements['workspace-content'].replaceChildren(cut.element); cut.afterMount();
  });
}
async function openAnimationEditor({ asset = null, pins = [], trigger = null } = {}) {
  if (!animationCanMutate() || !mayAbandonAssetAuthoring()) return;
  const libraryGeneration = libraryReadGeneration;
  const generation = ++animationOpenGeneration, projectId = state.project.projectId, revision = state.project.revision, workspace = state.workspace;
  const saved = { workspace, x: window.scrollX, y: window.scrollY, focus: trigger?.dataset.assetFocusKey ?? null, library: libraryOrigin() }; captureAssetDomState();
  let record, bindings;
  try { [record, bindings] = await Promise.all([asset ? readAnimationDetail(asset, { retry: true }) : null, resolveAnimationCuts(projectId, pins)]); }
  catch (error) { if (generation === animationOpenGeneration) showToast(error.message); return; }
  if (libraryGeneration !== libraryReadGeneration || generation !== animationOpenGeneration || state.project?.projectId !== projectId || state.project.revision !== revision || state.workspace !== workspace) return;
  let editor;
  editor = createAnimationEditorController({ initial: { projectId, projectRevision: revision, asset: record, selectedSlices: bindings, returnLabel: editorReturnLabel() }, host: {
    getContext: () => animationCurrentContext(editor), getSavedCuts: () => currentProjectSlices().map(({ slice }) => ({ ...slice, name: savedSliceLabel(slice), sliceVersion: slice.version })),
    resolveCuts: (cuts, options) => resolveAnimationCuts(projectId, cuts, options),
    saveClip: (intent, options) => animationPost(`${animationPath(projectId)}/clips/${encodeURIComponent(intent.assetId)}/save`, intent, options),
    readSavedOutcome: (_intent, { signal } = {}) => loadProject(projectId, { signal, canApply: () => activeAnimationEditor === editor }),
    onSaved: () => loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => activeAnimationEditor === editor }),
    editCut: options => editAnimationCut(editor, options), onBack: () => returnFromAnimation(editor),
    setMutationPending: setAssetMutationPending, announce: showToast, confirmDiscard: message => window.confirm(message),
  } });
  activeAnimationEditor = editor; animationReturnContext = saved; elements['workspace-content'].replaceChildren(editor.element); editor.afterMount();
}
function renderAnimationReviews(selectedId = null) {
  const fragment = document.createDocumentFragment(), library = currentClipLibrary();
  const pending = library.proposals.filter(proposal => selectedId ? proposal.proposalId === selectedId : ['PENDING', 'CHANGES_REQUESTED'].includes(proposal.status));
  for (const controller of animationReviewControllers.values()) { const review = controller.getState(); if (review.projectId === state.project.projectId && ['saving', 'uncertain'].includes(review.status) && !pending.some(proposal => proposal.proposalId === review.proposal.proposalId)) pending.push(review.proposal); }
  if (pending.length) fragment.append(sectionHeading('Animation proposals', 'Compare the saved and proposed frames. Your feedback returns to the agent; acceptance saves the Animation.'));
  for (const proposal of pending.filter(value => !selectedId || value.proposalId === selectedId)) {
    const projectId = state.project.projectId, key = `${projectId}:${proposal.proposalId}`;
    const getContext = () => ({ projectId: state.project?.projectId, projectRevision: state.project?.revision, proposal: currentClipLibrary().proposals.find(value => value.proposalId === proposal.proposalId), asset: currentClipLibrary().assets.find(value => value.assetId === proposal.content.assetId) ?? null });
    let controller = animationReviewControllers.get(key);
    if (controller && ['idle', 'done'].includes(controller.getState().status) && !controller.getState().intent && proposal.proposalVersion > controller.getState().proposal.proposalVersion) { controller.dispose(); animationReviewControllers.delete(key); controller = null; }
    if (!controller) { controller = createAnimationReviewController({ initial: { projectId, projectRevision: state.project.revision, proposal, currentAsset: getContext().asset }, host: {
      getContext, canRead: animationSupported, canMutate: animationCanMutate, onDetails: detail => libraryOpenReviewDetail('animation', detail), resolveCuts: (pins, options) => resolveAnimationCuts(projectId, pins, options),
      resolveDecision: (intent, options) => animationPost(`${animationPath(projectId)}/clip-proposals/${encodeURIComponent(intent.proposalId)}/resolve`, intent, options),
      refresh: () => loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => state.project?.projectId === projectId }),
      onSaved: () => loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => state.project?.projectId === projectId }),
      setMutationPending: setAssetMutationPending, announce: showToast,
    } }); animationReviewControllers.set(key, controller); }
    controller.reconcileContext(); fragment.append(controller.element); queueMicrotask(() => { if (controller.element.isConnected) controller.afterMount(); });
  }
  const completed = library.proposals.filter(proposal => !['PENDING', 'CHANGES_REQUESTED'].includes(proposal.status) && (!selectedId || proposal.proposalId === selectedId));
  if (completed.length) { const history = document.createElement('details'), summary = document.createElement('summary'); summary.textContent = `Completed Animation reviews (${completed.length})`; history.append(summary); for (const proposal of completed) { const row = document.createElement('p'); row.textContent = `${proposal.content.name} · ${proposal.status}`; history.append(row); } fragment.append(history); }
  return fragment;
}

let activeAssetEditor = null;
let assetEditorDeferredRender = false;
let assetEditorReturnContext = null;
let activeAssemblyEditor = null;
let activeEmbeddedAssetEditor = null;
let assemblyEditorReturnContext = null;
let assemblyOpenGeneration = 0;
let assemblyDeferredRender = false;
const assemblyReadCache = new Map();
const assemblyReviewControllers = new Map();
const assemblyEmbeddedControllers = new WeakMap();

function assemblySupported() { return state.uiMode === 'local' && state.assemblyAuthoringSupport === 'AVAILABLE'; }
function assemblyCanMutate() { return assemblySupported() && !state.assetMutationPending && !state.sourceMutationPending && !state.cutterPending && !state.roomMutationPending && !state.taskMutationPending && !state.backupMutationPending; }
function assemblyCurrentContext(editor) {
  return { projectId: state.project?.projectId, projectRevision: state.project?.revision,
    asset: currentAssemblyLibrary().assets.find(asset => asset.assetId === editor?.getState().context.assetId) ?? null };
}
function assemblyReadKey(asset) { return `${state.project.projectId}@${state.project.revision}:${asset.assetId}@${asset.assetVersion}:${asset.metadataVersion}`; }
function readAssemblyDetail(asset, { retry = false } = {}) {
  if (!assemblySupported()) return Promise.reject(new Error('Assembly authoring requires the local SQLite workspace.'));
  const projectId = state.project.projectId, revision = state.project.revision, key = assemblyReadKey(asset);
  const previous = assemblyReadCache.get(key);
  if (previous && (!retry || previous.status !== 'failed')) return previous.promise;
  const controller = new AbortController(), entry = { status: 'loading', record: null, controller, promise: null };
  const timer = setTimeout(() => controller.abort(), 8000);
  entry.promise = api(`/api/projects/${encodeURIComponent(projectId)}/assemblies/${encodeURIComponent(asset.assetId)}?assetVersion=${asset.assetVersion}`, { signal: controller.signal }).then(response => {
    const record = response.assets?.[0];
    if (response.projectId !== projectId || response.revision !== revision || record?.assetId !== asset.assetId || record?.assetVersion !== asset.assetVersion || record?.metadataVersion !== asset.metadataVersion || !Array.isArray(record.leafAssets) || !record.scene) throw new Error('The exact Assembly read changed. Refresh and reopen its saved version.');
    entry.status = 'ready'; entry.record = record; return record;
  }).catch(error => { entry.status = 'failed'; entry.error = error.message; throw error; }).finally(() => clearTimeout(timer));
  assemblyReadCache.set(key, entry);
  while (assemblyReadCache.size > 64) { const oldest = assemblyReadCache.keys().next().value; assemblyReadCache.get(oldest)?.controller.abort(); assemblyReadCache.delete(oldest); }
  return entry.promise;
}
function assemblyLibraryCard(asset) {
  const key = assemblyReadKey(asset), cached = assemblyReadCache.get(key);
  const card = renderAssemblyCard({ asset, scene: cached?.record?.scene, projectId: state.project.projectId });
  if (assemblySupported() && !cached) {
    const projectId = state.project.projectId, revision = state.project.revision;
    queueMicrotask(() => { if (!card.isConnected || state.workspace !== 'assets' || state.project?.projectId !== projectId || state.project?.revision !== revision) return;
      void readAssemblyDetail(asset).then(record => {
        if (!card.isConnected || state.workspace !== 'assets' || activeAssemblyEditor || activeAssetEditor || state.project?.projectId !== projectId || state.project?.revision !== revision || !currentAssemblyLibrary().assets.some(current => current.assetId === asset.assetId && current.assetVersion === asset.assetVersion && current.metadataVersion === asset.metadataVersion)) return;
        if (!card.contains(document.activeElement)) card.replaceWith(renderAssemblyCard({ asset, scene: record.scene, projectId }));
      }).catch(() => {});
    });
  }
  return card;
}

function returnFromAssemblyEditor(editor) {
  if (activeAssemblyEditor !== editor) return;
  const saved = assemblyEditorReturnContext;
  libraryRestoreOrigin(saved?.library, editor.getState());
  assemblyEmbeddedControllers.get(editor)?.dispose(); assemblyEmbeddedControllers.delete(editor);
  editor.dispose(); activeAssemblyEditor = null; activeEmbeddedAssetEditor = null; assemblyEditorReturnContext = null;
  document.body.dataset.assemblyEditorOpen = 'false';
  state.workspace = saved?.workspace ?? 'assets'; history.replaceState(null, '', `#${state.workspace}`);
  renderWorkspace({ preserveCutterDraft: true, preserveAssetDraft: true });
  requestAnimationFrame(() => {
    if (activeAssemblyEditor || activeAssetEditor || state.workspace !== (saved?.workspace ?? 'assets')) return;
    [...elements['workspace-content'].querySelectorAll('[data-asset-focus-key]')].find(control => control.dataset.assetFocusKey === saved?.focus)?.focus({ preventScroll: true });
    if (saved?.library) libraryRestoreCurrent(); else window.scrollTo(saved?.x ?? 0, saved?.y ?? 0);
  });
}

function editAssemblyCustomGeometry(editor, { draft, artwork, title }) {
  if (activeAssemblyEditor !== editor || !assemblySupported()) return Promise.reject(new Error('Return to the local Assembly editor before editing custom geometry.'));
  return new Promise(resolve => {
    const context = editor.getState().context, a = draft.assembly;
    const previous = assemblyEmbeddedControllers.get(editor);
    if (previous) { previous.dispose(); assemblyEmbeddedControllers.delete(editor); }
    let embedded;
    embedded = createAssetEditorController({
      initial: { mode: 'assembly-geometry', projectId: context.projectId, projectRevision: context.projectRevision, assetId: context.assetId, title,
        planeSize: { width: Math.max(1, a.placementBounds.width), height: Math.max(1, a.placementBounds.height) },
        geometry: { spatial: { schemaVersion: 1, coordinateSpace: 'image-pixels', unitsPerPixel: { x: a.unitsPerPixel, y: a.unitsPerPixel }, placementBounds: structuredClone(a.placementBounds), anchor: structuredClone(a.anchor),
          blockingRegions: draft.regions.map(({ transform: _transform, ...region }) => structuredClone(region)) },
          regionTransforms: Object.fromEntries(draft.regions.map(region => [region.regionId, structuredClone(region.transform)])) },
        artworkScene: artwork, returnLabel: 'Back to Assembly' }, resumeState: draft.session,
      host: { getContext: () => assemblyCurrentContext(editor), announce: showToast, confirmDiscard: message => window.confirm(message),
        onGestureSettled: () => { if (assemblyDeferredRender) { assemblyDeferredRender = false; renderWorkspace({ preserveAssetDraft: true }); } },
        onEmbeddedReturn: result => {
          if (activeAssemblyEditor !== editor || activeEmbeddedAssetEditor !== embedded) return;
          activeEmbeddedAssetEditor = null;
          embedded.dispose(); assemblyEmbeddedControllers.delete(editor);
          document.body.dataset.assetEditorOpen = 'false';
          elements['workspace-content'].replaceChildren(editor.element);
          resolve(result);
        } },
    });
    assemblyEmbeddedControllers.set(editor, embedded); activeEmbeddedAssetEditor = embedded;
    document.body.dataset.assetEditorOpen = 'true';
    elements['workspace-content'].replaceChildren(embedded.element); embedded.afterMount();
  });
}

async function openAssemblyEditor({ asset = null, trigger = null } = {}) {
  if (!assemblyCanMutate() || !mayAbandonAssetAuthoring()) return;
  const libraryGeneration = libraryReadGeneration;
  const generation = ++assemblyOpenGeneration, projectId = state.project.projectId, revision = state.project.revision, workspace = state.workspace;
  const saved = { workspace, x: window.scrollX, y: window.scrollY, focus: trigger?.dataset.assetFocusKey ?? null, library: libraryOrigin() };
  captureAssetDomState();
  let record = asset;
  try { if (asset) record = await readAssemblyDetail(asset, { retry: true }); }
  catch (error) { if (generation === assemblyOpenGeneration && state.project?.projectId === projectId && state.workspace === workspace) showToast(error.message); return; }
  if (libraryGeneration !== libraryReadGeneration || generation !== assemblyOpenGeneration || state.project?.projectId !== projectId || state.project?.revision !== revision || state.workspace !== workspace || !assemblyCanMutate()) return;
  let editor;
  const leafMap = new Map([...currentAssetLibrary().assets, ...(record?.leafAssets ?? [])].map(leaf => [`${leaf.assetId}@${leaf.assetVersion}:${leaf.metadataVersion}`, leaf]));
  editor = createAssemblyEditorController({ initial: { projectId, projectRevision: revision, asset: record, assets: [...leafMap.values()], returnLabel: editorReturnLabel() }, host: {
    getContext: () => assemblyCurrentContext(editor), getNativeAssets: () => currentAssetLibrary().assets, getComponentAssets: () => [...currentAssetLibrary().assets, ...currentClipLibrary().assets],
    resolveDraft: async ({ assembly }, { signal } = {}) => {
      const current = editor.getState(); const expectedRevision = current.context.projectRevision;
      const response = await api(`/api/projects/${encodeURIComponent(projectId)}/assemblies/resolve-draft`, { method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, signal: AbortSignal.any([signal ?? new AbortController().signal, AbortSignal.timeout(8000)]),
        body: JSON.stringify({ expectedRevision, assetId: current.context.assetId, name: current.model.name.trim() || 'Assembly preview', kind: current.model.kind, metadata: current.model.metadata, assembly, selection: current.preview }) });
      if (activeAssemblyEditor !== editor || response.projectId !== projectId || response.revision !== expectedRevision || state.project?.revision !== expectedRevision) throw new Error('The project changed during component resolution. Recheck the saved version.');
      return response.draft.leafAssets;
    },
    saveAssembly: (intent, { signal } = {}) => api(`/api/projects/${encodeURIComponent(intent.projectId)}/assemblies/${encodeURIComponent(intent.assetId)}/save`, { method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: intent.serialized ?? JSON.stringify(intent.payload), signal }),
    setMutationPending: setAssetMutationPending,
    readSavedOutcome: async (intent, { signal } = {}) => { await loadProject(intent.projectId, { signal, canApply: () => activeAssemblyEditor === editor }); return null; },
    onSaved: async receipt => {
      if (activeAssemblyEditor !== editor) return null;
      await loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => activeAssemblyEditor === editor });
      return currentAssemblyLibrary().assets.find(current => current.assetId === receipt.value.assetId && current.assetVersion === receipt.value.assetVersion && current.metadataVersion === receipt.value.metadataVersion) ?? null;
    },
    editCustomGeometry: options => editAssemblyCustomGeometry(editor, options),
    onGestureSettled: () => { if (assemblyDeferredRender && activeAssemblyEditor === editor) { assemblyDeferredRender = false; renderWorkspace({ preserveAssetDraft: true }); } },
    onBack: () => returnFromAssemblyEditor(editor), confirmDiscard: message => window.confirm(message), announce: showToast,
  } });
  activeAssemblyEditor = editor; assemblyEditorReturnContext = saved;
  cancelPinnedAssetsOnWorkspaceExit('assets'); state.workspace = 'assets'; history.replaceState(null, '', '#assets'); renderWorkspace();
}

function renderAssemblyReviews(selectedId = null) {
  const library = currentAssemblyLibrary(), fragment = document.createDocumentFragment();
  const pending = library.proposals.filter(proposal => selectedId ? proposal.proposalId === selectedId : ['PENDING', 'CHANGES_REQUESTED'].includes(proposal.status));
  for (const controller of assemblyReviewControllers.values()) {
    const review = controller.getState();
    if (review.projectId === state.project.projectId && ['saving', 'uncertain'].includes(review.status) && !pending.some(proposal => proposal.proposalId === review.proposal.proposalId)) pending.push(review.proposal);
  }
  if (pending.length) fragment.append(sectionHeading('Assembly proposals', 'Review the complete proposed composition. Acceptance saves one Assembly version; source Assets remain pinned.'));
  for (const proposal of pending.filter(value => !selectedId || value.proposalId === selectedId)) {
    const projectId = state.project.projectId, key = `${projectId}:${proposal.proposalId}`;
    let controller = assemblyReviewControllers.get(key);
    const getContext = () => {
      const currentProposal = currentAssemblyLibrary().proposals.find(value => value.proposalId === proposal.proposalId);
      return { projectId: state.project?.projectId, projectRevision: state.project?.revision, proposal: currentProposal,
        asset: currentAssemblyLibrary().assets.find(value => value.assetId === (currentProposal?.content.assetId ?? proposal.content.assetId)) ?? null };
    };
    const cachedReview = controller?.getState();
    if (cachedReview && ['idle', 'done'].includes(cachedReview.status) && !cachedReview.intent
        && proposal.status === 'PENDING' && proposal.proposalVersion > cachedReview.proposal.proposalVersion) {
      controller.dispose(); assemblyReviewControllers.delete(key); controller = null;
    }
    if (!controller) {
      controller = createAssemblyReviewController({ initial: { projectId, projectRevision: state.project.revision, proposal, currentAsset: getContext().asset }, host: {
        getContext, canRead: assemblySupported, canMutate: assemblyCanMutate, onDetails: detail => libraryOpenReviewDetail('assembly', detail), setMutationPending: setAssetMutationPending, announce: showToast,
        resolveDraft: async (content, selection, expectedRevision, { signal } = {}) => {
          const { assetId, name, kind, metadata, assembly } = content;
          const response = await api(`/api/projects/${encodeURIComponent(projectId)}/assemblies/resolve-draft`, { method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, signal, body: JSON.stringify({ expectedRevision, assetId, name, kind, metadata, assembly, selection }) });
          if (response.projectId !== projectId || response.revision !== expectedRevision) throw new Error('The project changed while resolving this proposal. Recheck it.'); return response.draft;
        },
        resolve: (intent, { signal } = {}) => api(`/api/projects/${encodeURIComponent(intent.projectId)}/assembly-proposals/${encodeURIComponent(intent.proposalId)}/resolve`, { method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, signal, body: intent.serialized }),
        refresh: () => loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => state.project?.projectId === projectId }),
        onSaved: () => loadProject(projectId, { signal: AbortSignal.timeout(8000), canApply: () => state.project?.projectId === projectId }),
      } });
      assemblyReviewControllers.set(key, controller);
    }
    controller.reconcileContext(); fragment.append(controller.element); queueMicrotask(() => { if (controller.element.isConnected) controller.afterMount(); });
  }
  const completed = library.proposals.filter(proposal => !['PENDING', 'CHANGES_REQUESTED'].includes(proposal.status) && (!selectedId || proposal.proposalId === selectedId));
  if (completed.length) {
    const history = document.createElement('details'), summary = document.createElement('summary'); summary.textContent = `Completed Assembly reviews (${completed.length})`; history.append(summary);
    for (const proposal of completed) { const row = document.createElement('p'); row.textContent = `${proposal.content.name} · ${proposal.status} · proposal v${proposal.proposalVersion}${proposal.feedback ? ` · ${proposal.feedback}` : ''}`; history.append(row); }
    fragment.append(history);
  }
  return fragment;
}

function mayAbandonAssetAuthoring() {
  for (const controller of new Set(sharedReviewControllers.values())) if (!controller.requestLeave()) return false;
  animationOpenGeneration += 1;
  for (const controller of animationReviewControllers.values()) if (!controller.requestLeave()) return false;
  if (activeAnimationEditor) { if (activeAnimationCut || !activeAnimationEditor.requestLeave()) return false; activeAnimationEditor.dispose(); activeAnimationEditor = null; }
  assemblyOpenGeneration += 1;
  for (const controller of assemblyReviewControllers.values()) if (!controller.requestLeave()) return false;
  if (activeAssemblyEditor) {
    if (!activeAssemblyEditor.requestLeave()) return false;
    assemblyEmbeddedControllers.get(activeAssemblyEditor)?.dispose(); assemblyEmbeddedControllers.delete(activeAssemblyEditor);
    activeAssemblyEditor.dispose(); activeAssemblyEditor = null; activeEmbeddedAssetEditor = null;
    document.body.dataset.assemblyEditorOpen = 'false';
  }
  if (!activeAssetEditor) return true;
  if (!activeAssetEditor.requestLeave()) return false;
  activeAssetEditor.dispose(); activeAssetEditor = null;
  document.body.dataset.assetEditorOpen = 'false';
  return true;
}

function assetEditorCurrentContext(editor) {
  const context = editor?.getState().context;
  return { projectId: state.project?.projectId, projectRevision: state.project?.revision,
    asset: currentAssetLibrary().assets.find((asset) => asset.assetId === context?.assetId) ?? null,
    slice: currentProjectSlices().find(({ slice }) => slice.sliceId === context?.sliceId)?.slice ?? null };
}

function returnFromAssetEditor(editor) {
  if (activeAssetEditor !== editor) return;
  const saved = assetEditorReturnContext;
  libraryRestoreOrigin(saved?.library, editor.getState());
  editor.dispose(); activeAssetEditor = null; assetEditorReturnContext = null;
  document.body.dataset.assetEditorOpen = 'false';
  state.workspace = saved?.workspace ?? 'assets'; history.replaceState(null, '', `#${state.workspace}`);
  renderWorkspace({ preserveCutterDraft: true, preserveAssetDraft: true });
  requestAnimationFrame(() => {
    if (activeAssetEditor || state.workspace !== (saved?.workspace ?? 'assets')) return;
    const controls = [...elements['workspace-content'].querySelectorAll('button,input,select')];
    const control = controls.find((item) => (saved?.assetFocus && item.dataset.assetFocusKey === saved.assetFocus)
      || (saved?.cutterFocus && cutterControlKey(item) === saved.cutterFocus)
      || (saved?.sliceId && item.dataset.createAssetSlice === saved.sliceId));
    control?.focus({ preventScroll: true }); if (saved?.library) libraryRestoreCurrent(); else window.scrollTo(saved?.x ?? 0, saved?.y ?? 0);
  });
}

function openAssetEditor({ asset = null, slice = null, trigger = null }) {
  if (state.uiMode === 'remote' || state.assetMutationPending || !mayAbandonAssetAuthoring()) return;
  captureCutterScroll(); captureAssetDomState();
  const binding = asset?.sliceBinding ?? slice;
  const pixelSize = { width: binding?.width ?? binding?.rectangle?.width, height: binding?.height ?? binding?.rectangle?.height };
  const digest = binding?.digest;
  if (!/^[a-f0-9]{64}$/.test(digest ?? '')) { showToast('The exact saved image is unavailable. Reload before opening this Asset.'); return; }
  assetEditorReturnContext = { workspace: state.workspace, x: window.scrollX, y: window.scrollY, library: libraryOrigin(),
    assetFocus: trigger?.dataset.assetFocusKey ?? null, cutterFocus: cutterControlKey(trigger), sliceId: trigger?.dataset.createAssetSlice ?? null };
  let editor;
  editor = createAssetEditorController({
    initial: { projectId: state.project.projectId, projectRevision: state.project.revision, asset, slice,
      pixelSize, previewUrl: `/api/projects/${encodeURIComponent(state.project.projectId)}/artifacts/sha256/${digest}`,
      returnLabel: editorReturnLabel() },
    host: {
      getContext: () => assetEditorCurrentContext(editor),
      saveAsset: (intent, { signal } = {}) => api(`/api/projects/${encodeURIComponent(intent.projectId)}/assets/${encodeURIComponent(intent.assetId)}/save`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: intent.serialized ?? JSON.stringify(intent.payload), signal,
      }),
      readSavedOutcome: async (intent, { signal } = {}) => {
        await loadProject(intent.projectId, { signal, canApply: () => activeAssetEditor === editor });
        // A matching head cannot prove which idempotency key produced it. Only
        // the exact Save receipt or identical replay resolves uncertain delivery.
        return null;
      },
      setMutationPending: setAssetMutationPending,
      onGestureSettled: () => { if (assetEditorDeferredRender && activeAssetEditor === editor) { assetEditorDeferredRender = false; renderProject({ preserveCutterDraft: true }); } },
      onSaved: async (receipt) => {
        if (activeAssetEditor !== editor) return null;
        await loadProject(editor.getState().context.projectId, { signal: AbortSignal.timeout(8_000), canApply: () => activeAssetEditor === editor });
        return currentAssetLibrary().assets.find((asset) => asset.assetId === receipt.value.assetId
          && asset.assetVersion === receipt.value.assetVersion && asset.metadataVersion === receipt.value.metadataVersion) ?? null;
      },
      onBack: () => returnFromAssetEditor(editor), confirmDiscard: (message) => window.confirm(message), announce: showToast,
    },
  });
  activeAssetEditor = editor;
  cancelPinnedAssetsOnWorkspaceExit('assets'); state.workspace = 'assets'; history.replaceState(null, '', '#assets'); renderWorkspace();
}

window.addEventListener('beforeunload', (event) => {
  if (roomMoveTools.hasPending()) { event.preventDefault(); event.returnValue = ''; }
  if (state.roomNavigation.creation && (state.roomNavigation.creation.attempt || JSON.stringify(state.roomNavigation.creation.values) !== state.roomNavigation.creation.initial)) { event.preventDefault(); event.returnValue = ''; }
  if (activeAnimationEditor || [...animationReviewControllers.values()].some(controller => ['saving', 'uncertain'].includes(controller.getState().status)) || activeAssetEditor || activeAssemblyEditor || [...assemblyReviewControllers.values()].some(controller => ['saving', 'uncertain'].includes(controller.getState().status))) { event.preventDefault(); event.returnValue = ''; }
});
elements['workspace-content'].addEventListener('click', libraryHandleClick);
elements['workspace-content'].addEventListener('input', event => {
  if (event.target.dataset.libraryFilter !== 'search') return;
  captureLibraryDom(); libraryUi.filters[libraryUi.tab].search = event.target.value; libraryRefreshListing();
});
elements['workspace-content'].addEventListener('change', event => {
  const field = event.target.dataset.libraryFilter;
  if (!['content', 'use'].includes(field)) return;
  captureLibraryDom(); libraryUi.filters[libraryUi.tab][field] = event.target.value; libraryRefreshListing();
});
elements['workspace-content'].addEventListener('click', event => {
  if (state.workspace === 'rooms' && roomSurfaceTools.hasUnresolved()
      && event.target.closest('[data-room-view], [data-room-control="editor-tool"]')) {
    event.stopImmediatePropagation(); showToast('Resolve the unconfirmed Surface change or queued clicks first.'); return;
  }
  const control = event.target.closest('[data-library-native-proposal]'); if (!control || control.disabled || state.assetMutationPending) return;
  const proposal = currentAssetLibrary().proposals.find(value => value.proposalId === control.dataset.libraryNativeProposal);
  const item = proposal?.items.find(value => value.itemId === control.dataset.libraryNativeItem); if (!item) return;
  libraryOpenReviewDetail('image', { side: 'proposed', record: item, projectId: state.project.projectId, projectRevision: state.project.revision, proposalId: proposal.proposalId, proposalVersion: proposal.proposalVersion, itemId: item.itemId });
});
elements['workspace-content'].addEventListener('click', (event) => {
  const animationOpen = event.target.closest('[data-animation-open]'), animationCreate = event.target.closest('[data-create-animation]');
  if (animationOpen || animationCreate) {
    if ((animationOpen ?? animationCreate).disabled) return;
    const asset = animationOpen ? currentClipLibrary().assets.find(value => value.assetId === animationOpen.dataset.animationOpen) : null;
    if (animationOpen && !asset) { showToast('This Animation changed. Refresh and choose its saved version.'); return; }
    const pins = [...elements['workspace-content'].querySelectorAll('[data-animation-select-cut]:checked')].map(node => ({ sliceId: node.dataset.animationSelectCut, sliceVersion: Number(node.dataset.sliceVersion) }));
    void openAnimationEditor({ asset, pins, trigger: animationOpen ?? animationCreate }); return;
  }
  const assemblyOpen = event.target.closest('[data-assembly-open]'), assemblyCreate = event.target.closest('[data-create-assembly]');
  if (assemblyOpen || assemblyCreate) {
    if ((assemblyOpen ?? assemblyCreate).disabled) return;
    const asset = assemblyOpen ? currentAssemblyLibrary().assets.find(current => current.assetId === assemblyOpen.dataset.assemblyOpen) : null;
    if (assemblyOpen && !asset) { showToast('The saved Assembly changed. Refresh and choose its current version.'); return; }
    void openAssemblyEditor({ asset, trigger: assemblyOpen ?? assemblyCreate }); return;
  }
  const create = event.target.closest('[data-create-asset-slice]');
  if (!create) return;
  const pinned = currentProjectSlices().find(({ slice }) => slice.sliceId === create.dataset.createAssetSlice && slice.version === Number(create.dataset.sliceVersion));
  if (!pinned) { showToast('This saved cut changed. Reload and select its current version.'); return; }
  openAssetEditor({ slice: pinned.slice, trigger: create });
});

function renderAssetLibrary(snapshot) { return renderLibraryWorkspace(snapshot); }

function currentRoomLibrary(snapshot = state.project?.snapshot) {
  return snapshot?.roomLibrary ?? { schemaVersion: 1, archetypes: [], variants: [], proposals: [] };
}

function exactRoomHead(entry) {
  return entry?.versions?.find(({ version }) => version === entry.headVersion) ?? null;
}

function roomHead(entry) {
  return exactRoomHead(entry) ?? entry?.versions?.at(-1) ?? null;
}

function roomHeadFindingProjection(entry) {
  const head = exactRoomHead(entry);
  if (!head || !Array.isArray(head.findings)) return { state: 'UNAVAILABLE', head: null, errors: [] };
  return {
    state: 'AVAILABLE',
    head,
    errors: head.findings.filter(({ severity }) => severity === 'ERROR'),
  };
}

function roomFindingFocusKey(roomVariantId, roomVersion, findingId) {
  return `room-finding:${roomVariantId}:${roomVersion}:${findingId}`;
}

function selectRoomFinding(variant, finding) {
  if (!state.project || !variant || !finding) return null;
  const selection = {
    projectId: state.project.projectId,
    roomVariantId: variant.roomVariantId,
    roomVersion: variant.version,
    findingId: finding.findingId,
  };
  state.roomUi.selectedFinding = selection;
  if (finding.targetKind === 'roomPlacement'
      && variant.placements.some(({ placementId }) => placementId === finding.targetId)) {
    state.roomUi.selectedPlacementId = finding.targetId; state.roomUi.selectedConnectorId = null;
  } else if (finding.targetKind === 'roomConnector'
      && variant.connectors.some(({ connectorId }) => connectorId === finding.targetId)) {
    state.roomUi.selectedConnectorId = finding.targetId; state.roomUi.selectedPlacementId = null;
  }
  return roomFindingFocusKey(variant.roomVariantId, variant.version, finding.findingId);
}

function currentRoomVariant(snapshot = state.project?.snapshot) {
  const library = currentRoomLibrary(snapshot);
  const entry = library.variants.find(({ roomVariantId }) => roomVariantId === state.roomUi.selectedRoomVariantId)
    ?? library.variants[0];
  return { entry, variant: roomHead(entry) };
}

function displayedRoomVariant() {
  const { variant } = currentRoomVariant();
  return variant ? roomMoveTools.project(variant) : variant;
}

const ROOM_EDITOR_TOOLS = Object.freeze([
  ['SELECT', '↖', 'Select', 'Click an asset or entrance to inspect it. To change a cell, choose Room floor, Outside room or Blocked in room on the left, then click the cell.'],
  ['PAINT_ROOM', '■', 'Room floor', 'Click a cell to make it usable room floor. Save changes keeps all Room edits together.'],
  ['PAINT_VOID', '▧', 'Outside room', 'Click a cell to exclude it from the room. Save changes keeps all Room edits together.'],
  ['PAINT_BLOCKED', '⊠', 'Blocked in room', 'Click a cell to keep it inside the room but block passage. Save changes keeps all Room edits together.'],
  ['ENTRANCE', '⇥', 'Entrance', 'Add and inspect openings on the room edge.'],
  ['SURFACE', '▦', 'Surface', 'Paint replaces an existing Surface. Fill previews a complete arrangement before saving. Orange cells need an explicit overlap choice.'],
  ['PROP', '◆', 'Prop', 'Choose a prop or item and place copies on the canvas.'],
  ['CLEAR', '⌫', 'Clear', 'Choose a prop or surface on the canvas to remove it after confirmation.'],
]);

function roomShapeDraft(variant) {
  variant = variant ? roomMoveTools.project(variant) : variant;
  if (!variant) return null;
  if (!state.roomUi.shapeDraft || (state.roomUi.shapeDraft.roomVariantId !== variant.roomVariantId && !state.roomUi.shapeDraft.dirty)) {
    state.roomUi.shapeDraft = {
      roomVariantId: variant.roomVariantId,
      baseVersion: variant.version,
      voidCells: structuredClone(variant.voidCells ?? []),
      blockedCells: structuredClone(variant.blockedCells ?? []),
      dirty: false,
    };
    state.roomUi.shapeConflict = null;
  }
  return state.roomUi.shapeDraft;
}

function roomCellKind(variant, x, y) {
  const draft = roomShapeDraft(variant); const key = `${x},${y}`;
  if (draft?.voidCells.some((cell) => `${cell.x},${cell.y}` === key)) return 'VOID';
  if (draft?.blockedCells.some((cell) => `${cell.x},${cell.y}` === key)) return 'BLOCKED';
  return 'ROOM';
}

function roomSurfaceContext() {
  const variant = displayedRoomVariant();
  if (!variant || !state.project) return null;
  const palette = currentAssetLibrary().assets;
  const assets = [...new Map([...palette, ...state.roomUi.pinnedAssets.assets].map(asset => [roomAssetPinKey(asset), asset])).values()];
  return {
    projectId: state.project.projectId, revision: state.project.revision, room: variant,
    archetype: currentRoomLibrary().archetypes.find(value => value.roomArchetypeId === variant.roomArchetypeId && value.version === variant.archetypeVersion),
    assets, palette, active: state.workspace === 'rooms' && state.roomUi.activeTool === 'SURFACE' && state.roomUi.view === 'editor',
    dirtyShape: false, draftGeneration: roomMoveTools.getState().sequence, pinsReady: roomPinnedAssetsReady(variant),
    readOnly: !state.agentAccessCsrf || state.uiMode === 'remote',
    otherPending: roomMoveTools.isLocked(),
  };
}

function refreshRoomSurfaceDom({ placements = false } = {}) {
  if (state.workspace !== 'rooms') return;
  const root = elements['workspace-content'];
  if (state.roomUi.activeTool === 'SURFACE') {
    const surface = roomSurfaceTools.getState();
    const asset = surface.mode === 'paint' && surface.pool.length
      ? currentAssetLibrary().assets.find(value => roomAssetPinKey(value) === roomAssetPinKey(surface.pool[0])) : null;
    if (asset) { armRoomPaletteAsset(asset); state.roomUi.placementRotation = surface.rotation; }
    else clearRoomPaletteAsset();
  }
  const previousPanel = root.querySelector('[data-surface-tools]');
  if (previousPanel) {
    const focused = document.activeElement;
    const focusAction = focused?.dataset.surfaceAction, focusPin = focused?.dataset.surfacePoolPin;
    const scroll = root.querySelector('.room-editor-dock')?.scrollTop;
    previousPanel.replaceWith(roomSurfaceTools.render());
    const nextFocus = [...root.querySelectorAll('[data-surface-action], [data-surface-pool-pin]')]
      .find(value => (focusAction && value.dataset.surfaceAction === focusAction) || (focusPin && value.dataset.surfacePoolPin === focusPin));
    nextFocus?.focus({ preventScroll: true });
    if (scroll !== undefined) root.querySelector('.room-editor-dock').scrollTop = scroll;
  }
  const board = root.querySelector('[data-room-board]');
  if (board && placements) {
    const { variant } = currentRoomVariant();
    const replacement = renderRoomCanvas(variant, state.project.snapshot);
    // Preserve the actual grid, viewport, cell focus and pointer target. Only
    // confirmed placement images change after the semantic command succeeds.
    board.querySelectorAll('.room-placement').forEach(value => value.remove());
    for (const value of replacement.querySelectorAll('.room-placement')) board.append(value);
    root.querySelector('.room-tool-options')?.replaceWith(renderRoomToolOptions(variant));
    const previousAttention = root.querySelector('.room-error-attention');
    const attention = renderRoomErrorAttention(currentRoomVariant().entry);
    if (previousAttention) previousAttention.replaceWith(attention ?? document.createTextNode(''));
    else if (attention) root.querySelector('.room-header')?.after(attention);
    const header = root.querySelector('.room-header'), archetype = roomSurfaceContext().archetype;
    const errors = variant.findings.filter(value => value.severity === 'ERROR').length;
    const selectedOption = header?.querySelector('select')?.selectedOptions[0];
    if (selectedOption) selectedOption.textContent = `${variant.displayName} · ${archetype.kind} · ${variant.lifecycle} v${variant.version}${errors ? ` · ${errors} saved errors` : ''}`;
    const detail = header?.querySelector('h2 + p');
    if (detail) detail.textContent = `${archetype.displayName} · ${findingSummary(variant.findings)}`;
    const technical = header?.querySelector('.room-header-technical code');
    if (technical) technical.textContent = `${variant.roomVariantId} · archetype ${variant.roomArchetypeId}@${variant.archetypeVersion} · room version ${variant.version} · ${variant.lifecycle}`;
    renderWorkspaceHeader();
  }
  if (board) roomSurfaceTools.decorate(board);
  if (board) updateRoomPlacementGhostDom();
}

let roomSurfaceDraftUndo = null;
const roomSurfaceTools = createRoomSurfaceTools({
  getContext: roomSurfaceContext, spanOf: roomAssetSpan, visual: roomPlacementVisual, thumbnail: safeV2Preview,
  changed: refreshRoomSurfaceDom,
  stage(plan) {
    const previous = structuredClone(displayedRoomVariant().placements);
    const removed = new Set(plan.removals.map(item => typeof item === 'string' ? item : item.placementId));
    const result = roomMoveTools.update(room => { room.placements = [...room.placements.filter(item => !removed.has(item.placementId)), ...structuredClone(plan.additions)]; }, 'surface');
    if (result) roomSurfaceDraftUndo = { sequence: roomMoveTools.getState().sequence, placements: previous };
    return result;
  },
  stageUndo() {
    if (!roomSurfaceDraftUndo || roomSurfaceDraftUndo.sequence !== roomMoveTools.getState().sequence) return false;
    const previous = roomSurfaceDraftUndo; roomSurfaceDraftUndo = null;
    return roomMoveTools.update(room => { room.placements = structuredClone(previous.placements); }, 'surface');
  },
  busyChanged(pending) {
    if (pending) projectLoadGeneration += 1;
    setRoomMutationPending(pending);
    // Surface paint accepts a bounded queue of clicks while a preceding click
    // saves. Other room commands and navigation remain locked.
    if (pending && state.roomUi.activeTool === 'SURFACE') {
      for (const cell of elements['workspace-content'].querySelectorAll('[data-room-control="cell"]')) cell.disabled = false;
    }
  },
  send(operation, request) {
    return api(`/api/projects/${encodeURIComponent(request.projectId)}/rooms/${encodeURIComponent(request.roomVariantId)}/${operation}`, {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: JSON.stringify(request.body),
    });
  },
  saved(response, request) {
    if (state.project?.projectId !== request.projectId || state.project.revision > response.revision) throw new Error('The project context changed. Retry to resolve the saved result.');
    const room = response.value.roomVariant;
    const entry = currentRoomLibrary().variants.find(value => value.roomVariantId === request.roomVariantId);
    if (!entry || room.roomVariantId !== entry.roomVariantId || room.version !== request.body.expectedRoomVariantVersion + 1) throw new Error('The exact saved room could not be verified. Retry the same change.');
    if (!entry.versions.some(value => value.version === room.version)) entry.versions.push(room);
    entry.headVersion = room.version; state.project.revision = response.revision;
    if (state.roomUi.pinnedAssets.status === 'ready') {
      state.roomUi.pinnedAssets.key = roomPinnedAssetsKey(roomPinnedAssetsContext(request.projectId, response.revision, room));
    }
    state.roomUi.shapeDraft = null; state.roomUi.selectedPlacementId = null; state.roomUi.selectedFinding = null;
    if (response.event && !state.activity.some(value => value.eventId === response.event.eventId)) state.activity.push(response.event);
    const option = [...elements['project-select'].options].find(value => value.value === request.projectId);
    if (option) option.textContent = `${state.project.snapshot.project.name} · r${response.revision}`;
    cancelRoomPreviewLoad();
    refreshRoomSurfaceDom({ placements: true });
  },
});

elements['workspace-content'].addEventListener('click', event => {
  if (!roomSurfaceContext()?.active) return;
  const cell = event.target.closest('[data-room-control="cell"]');
  if (!cell) return;
  event.stopImmediatePropagation();
  roomSurfaceTools.clickCell({ x: Number(cell.dataset.x), y: Number(cell.dataset.y) });
}, true);
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
  elements['workspace-content'].addEventListener(type, event => {
    if (!roomSurfaceContext()?.active) return;
    const board = event.target.closest('[data-room-board]'); if (!board) return;
    if (roomSurfaceTools.pointer(event, roomCellFromPointer(board, event), board)) event.stopImmediatePropagation();
  }, true);
}

function roomShapeDraftChanged(variant, draft) {
  return JSON.stringify(draft.voidCells) !== JSON.stringify(variant.voidCells ?? [])
    || JSON.stringify(draft.blockedCells) !== JSON.stringify(variant.blockedCells ?? []);
}

function renderRoomToolbox(variant) {
  const toolbox = document.createElement('nav'); toolbox.className = 'room-toolbox room-panel'; toolbox.setAttribute('aria-label', 'Room editor tools');
  const title = document.createElement('strong'); title.textContent = 'Tools'; toolbox.append(title);
  for (const [value, iconText, label, description] of ROOM_EDITOR_TOOLS) {
    const button = roomControl('', 'editor-tool', { editorTool: value }); button.className = 'room-tool';
    button.dataset.roomFocusKey = `room-tool-${value}`;
    button.dataset.selected = String(state.roomUi.activeTool === value); button.setAttribute('aria-pressed', String(state.roomUi.activeTool === value));
    button.title = `${label}: ${description}`; button.disabled = variant.lifecycle !== 'DRAFT' && value !== 'SELECT';
    const icon = document.createElement('span'); icon.className = 'room-tool-icon'; icon.setAttribute('aria-hidden', 'true'); icon.textContent = iconText;
    const copy = document.createElement('span'); copy.textContent = label; button.append(icon, copy); toolbox.append(button);
  }
  return toolbox;
}

function roomActiveToolCopy() {
  return ROOM_EDITOR_TOOLS.find(([value]) => value === state.roomUi.activeTool) ?? ROOM_EDITOR_TOOLS[0];
}

let roomMoveResultNotice = null;
function roomEditorStatusText(variant, draft, moveState) {
  if (moveState.pending) return moveState.message;
  if (variant.lifecycle !== 'DRAFT' || state.roomUi.shapeConflict || draft.dirty) roomMoveResultNotice = null;
  if (variant.lifecycle !== 'DRAFT') return `Read-only · ${variant.lifecycle} room version ${variant.version}`;
  if (state.roomUi.shapeConflict) return 'Conflict · reload the saved shape';
  if (draft.dirty) return 'Unsaved shape changes';
  if (roomMoveResultNotice && (roomMoveResultNotice.projectId !== state.project?.projectId
      || roomMoveResultNotice.roomVariantId !== variant.roomVariantId
      || roomMoveResultNotice.revision !== state.project?.revision
      || roomMoveResultNotice.version !== variant.version)) roomMoveResultNotice = null;
  return roomMoveResultNotice?.message || `Saved · room version ${variant.version}`;
}

function renderRoomToolOptions(variant) {
  const draft = roomShapeDraft(variant); const [, , label, description] = roomActiveToolCopy();
  const bar = document.createElement('section'); bar.className = 'room-tool-options'; bar.dataset.activeRoomTool = state.roomUi.activeTool;
  const copy = document.createElement('div'); const title = document.createElement('strong'); title.textContent = `Active tool · ${label}`;
  const guidance = document.createElement('span'); guidance.textContent = description; copy.append(title, guidance);
  const status = document.createElement('div'); status.className = 'room-editor-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const moveState = roomMoveTools.getState();
  status.textContent = roomEditorStatusText(variant, draft, moveState);
  status.dataset.moveNotice = String(Boolean(moveState.pending || roomMoveResultNotice));
  status.dataset.movePhase = moveState.phase;
  status.dataset.dirty = String(moveState.dirty); status.dataset.conflict = String(Boolean(state.roomUi.shapeConflict));
  const actions = document.createElement('div'); actions.className = 'room-tool-actions';
  const save = roomControl('Save changes', 'editor-save'); save.classList.remove('secondary'); save.disabled = !moveState.dirty || moveState.locked || variant.lifecycle !== 'DRAFT';
  save.title = save.disabled ? (moveState.locked ? 'Resolve the current save first.' : 'No unsaved Room changes.') : 'Check the complete Room and save all changes in one version.';
  const reset = roomControl('Discard changes', 'editor-discard');
  reset.disabled = !moveState.dirty || moveState.locked; reset.title = reset.disabled ? 'No discardable Room changes.' : 'Discard all unsaved Room edits and return to the saved Room.'; actions.append(save, reset);
  if (['uncertain', 'refresh'].includes(moveState.phase)) {
    const retry = document.createElement('button'); retry.type = 'button'; retry.dataset.roomMoveRetry = '';
    retry.dataset.roomFocusKey = 'room-move-retry';
    retry.textContent = moveState.phase === 'uncertain' ? 'Retry same save' : 'Read saved Room again';
    retry.disabled = moveState.running; retry.addEventListener('click', () => { void roomMoveTools.retry(); }); actions.append(retry);
  }
  const lastEdit = document.createElement('span'); lastEdit.className = 'room-last-edit'; lastEdit.textContent = state.roomUi.lastShapeEdit ?? '';
  bar.append(copy, status, actions, lastEdit); return bar;
}

function renderRoomDockNavigation() {
  const navigation = document.createElement('nav'); navigation.className = 'room-dock-navigation'; navigation.setAttribute('aria-label', 'Room editor panels');
  for (const [value, label] of [['tool', 'Tool options'], ['properties', 'Purpose & settings'], ['check', 'Check room']]) {
    const button = roomControl(label, 'editor-panel', { editorPanel: value }); button.dataset.selected = String(state.roomUi.dockPanel === value);
    button.dataset.roomFocusKey = `room-panel-${value}`;
    button.setAttribute('aria-pressed', String(state.roomUi.dockPanel === value)); navigation.append(button);
  }
  return navigation;
}

let roomPinnedAssetsRequest = { generation: 0, controller: null };
function cancelRoomPinnedAssets() {
  roomPinnedAssetsRequest.controller?.abort();
  roomPinnedAssetsRequest = { generation: roomPinnedAssetsRequest.generation + 1, controller: null };
  state.roomUi.pinnedAssets = { key: null, status: 'idle', assets: [] };
}
function cancelPinnedAssetsOnWorkspaceExit(nextWorkspace) {
  if (state.workspace === 'rooms' && nextWorkspace !== 'rooms' && state.roomUi.pinnedAssets.status === 'loading') cancelRoomPinnedAssets();
}
function selectedRoomPinnedContext() {
  const { variant } = currentRoomVariant();
  return state.project && variant ? roomPinnedAssetsContext(state.project.projectId, state.project.revision, variant) : null;
}
function roomPinnedAssetsReady(variant, snapshot = state.project?.snapshot) {
  return !variant || variant.placements.every((placement) => Boolean(roomAssetSpan(exactRoomAsset(placement, snapshot), placement.rotation)));
}
function ensureRoomPinnedAssets(variant, snapshot, { retry = false } = {}) {
  const context = roomPinnedAssetsContext(state.project.projectId, state.project.revision, variant);
  const key = roomPinnedAssetsKey(context);
  if (variant.placements.every((placement) => currentAssetLibrary(snapshot).assets.some((asset) => roomAssetPinKey(asset) === roomAssetPinKey(placement)))) {
    if (state.roomUi.pinnedAssets.key !== null) cancelRoomPinnedAssets();
    return;
  }
  if (!retry && state.roomUi.pinnedAssets.key === key
      && (state.roomUi.pinnedAssets.status !== 'loading' || roomPinnedAssetsRequest.controller)) return;
  cancelRoomPinnedAssets();
  const controller = new AbortController(); const generation = roomPinnedAssetsRequest.generation;
  roomPinnedAssetsRequest.controller = controller;
  state.roomUi.pinnedAssets = { key, status: 'loading', assets: [] };
  const placements = structuredClone(variant.placements);
  const timer = setTimeout(() => controller.abort(), 8_000);
  const owns = () => generation === roomPinnedAssetsRequest.generation && state.workspace === 'rooms'
    && state.roomUi.pinnedAssets.key === key && roomPinnedAssetsKey(selectedRoomPinnedContext() ?? {}) === key;
  void (async () => {
    try {
      const value = await api(roomPinnedAssetsPath(context), { signal: controller.signal });
      if (!owns()) return;
      if (controller.signal.aborted) throw new Error('Pinned Asset read expired.');
      const assets = normalizeRoomPinnedAssets(value, context, placements);
      state.roomUi.pinnedAssets = { key, status: 'ready', assets };
    } catch {
      if (!owns()) return;
      state.roomUi.pinnedAssets = { key, status: 'unavailable', assets: [] };
    } finally {
      clearTimeout(timer);
      if (generation === roomPinnedAssetsRequest.generation && roomPinnedAssetsRequest.controller === controller) roomPinnedAssetsRequest.controller = null;
      if (owns()) {
        const previewDomState = state.roomUi.view === 'preview' ? captureRoomPreviewDomState() : null;
        renderWorkspace({ preserveRoomDraft: true });
        restoreRoomPreviewDomState(previewDomState);
      }
    }
  })();
}
elements['workspace-content'].addEventListener('click', (event) => {
  if (!event.target.closest('[data-room-pinned-assets-retry]') || state.workspace !== 'rooms') return;
  const { variant } = currentRoomVariant(); if (!variant) return;
  ensureRoomPinnedAssets(variant, state.project.snapshot, { retry: true }); renderWorkspace({ preserveRoomDraft: true });
});

function renderRoomPinnedAssetsStatus(variant, snapshot) {
  const ready = roomPinnedAssetsReady(variant, snapshot);
  const section = document.createElement('section'); section.className = 'room-panel';
  section.dataset.roomPinnedAssetsState = ready ? 'ready' : state.roomUi.pinnedAssets.status === 'loading' ? 'loading' : 'unavailable';
  if (ready) { section.hidden = true; return section; }
  const copy = document.createElement('p'); copy.setAttribute('role', 'status');
  copy.textContent = section.dataset.roomPinnedAssetsState === 'loading'
    ? 'Loading the exact Asset versions saved in this Room. Room edits wait until their geometry is available.'
    : 'The exact saved Asset versions could not be loaded. No replacement geometry is shown. Retry or choose another Room.';
  section.append(copy);
  if (section.dataset.roomPinnedAssetsState === 'unavailable') {
    const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'secondary';
    retry.dataset.roomPinnedAssetsRetry = ''; retry.textContent = 'Retry saved Assets'; section.append(retry);
  }
  return section;
}
function applyRoomPinnedAssetsLock(editor, variant, snapshot) {
  if (roomPinnedAssetsReady(variant, snapshot)) return;
  editor.dataset.roomPinnedAssetsBlocked = 'true';
  for (const control of editor.querySelectorAll('button, input, select, textarea')) {
    if (control.matches('[data-room-zoom-slider], [data-room-layer], [data-room-control="zoom"], [data-room-control="editor-panel"], [data-room-control="finding"]')) continue;
    control.disabled = true;
  }
}

function exactRoomAsset(placement, snapshot = state.project?.snapshot) {
  const current = currentAssetLibrary(snapshot).assets.find((asset) => (
    asset.assetId === placement.assetId
      && asset.assetVersion === placement.assetVersion
      && asset.metadataVersion === placement.metadataVersion
  ));
  if (current) return current;
  if (snapshot !== state.project?.snapshot) return null;
  const context = selectedRoomPinnedContext(); const cached = state.roomUi.pinnedAssets;
  if (!context || cached?.status !== 'ready' || cached.key !== roomPinnedAssetsKey(context)) return null;
  return cached.assets.find((asset) => roomAssetPinKey(asset) === roomAssetPinKey(placement)) ?? null;
}

function roomAssetSpan(asset, rotation = 0) {
  const span = asset?.metadata?.spanTiles;
  if (!Number.isSafeInteger(span?.width) || !Number.isSafeInteger(span?.height) || span.width < 1 || span.height < 1) return null;
  return rotation === 90 || rotation === 270
    ? { width: span.height, height: span.width }
    : span;
}

function roomPlacementVisual(asset, rotation) {
  if (Object.hasOwn(asset?.metadata ?? {}, 'spatial')) {
    try {
      const geometry = transformAssetSpatialGeometry(resolveAssetSpatialGeometry(asset), { rotation });
      const invalid = geometry.findings.find((finding) => finding.severity === 'ERROR');
      if (invalid) throw new Error(invalid.explanation);
      const pixels = asset.metadata.pixelSize ?? { width: asset.sliceBinding.width, height: asset.sliceBinding.height };
      const digest = asset.sliceBinding?.digest;
      if (!/^[a-f0-9]{64}$/.test(digest ?? '')) throw new Error('The exact saved image is unavailable.');
      const svg = roomPreviewSvgElement('svg', { viewBox: `0 0 ${geometry.occupancy.width} ${geometry.occupancy.height}`, preserveAspectRatio: 'none', 'aria-hidden': 'true', class: 'room-spatial-visual' });
      const segment = { visualExtent: geometry.imageBounds, sourceRect: { x: 0, y: 0, width: 1, height: 1 }, artifact: { pixelSize: pixels } };
      const image = roomPreviewSvgElement('image', { href: `/api/projects/${encodeURIComponent(state.project.projectId)}/artifacts/sha256/${digest}`, width: pixels.width, height: pixels.height, transform: `matrix(${roomPreviewImageMatrix(segment, rotation).join(' ')})` });
      svg.append(image); return svg;
    } catch (error) { const unavailable = document.createElement('span'); unavailable.textContent = error.message; unavailable.className = 'room-spatial-unavailable'; return unavailable; }
  }
  const authored = asset?.metadata?.spanTiles ?? { width: 1, height: 1 };
  const rotated = roomAssetSpan(asset, rotation);
  const visual = safeV2Preview(asset); visual.classList.add('room-placement-visual');
  visual.dataset.rotation = String(rotation);
  visual.style.setProperty('--room-placement-visual-rotation', `${rotation}deg`);
  visual.style.setProperty('--room-placement-visual-width', `${(authored.width / rotated.width) * 100}%`);
  visual.style.setProperty('--room-placement-visual-height', `${(authored.height / rotated.height) * 100}%`);
  return visual;
}

function roomRectsIntersect(left, right) {
  return left.x < right.x + right.width && left.x + left.width > right.x
    && left.y < right.y + right.height && left.y + left.height > right.y;
}

function roomRotatedLocalRect(rect, span, rotation) {
  if (rotation === 0) return { ...rect };
  if (rotation === 90) return { x: span.height - (rect.y + rect.height), y: rect.x, width: rect.height, height: rect.width };
  if (rotation === 180) return { x: span.width - (rect.x + rect.width), y: span.height - (rect.y + rect.height), width: rect.width, height: rect.height };
  return { x: rect.y, y: span.width - (rect.x + rect.width), width: rect.height, height: rect.width };
}

function roomPlacementBlockingShapes(asset, anchor, rotation) {
  const geometry = transformAssetSpatialGeometry(resolveAssetSpatialGeometry(asset), { origin: anchor, rotation });
  const invalid = geometry.findings.find((finding) => finding.severity === 'ERROR');
  if (invalid) throw new Error(invalid.explanation);
  return geometry.regions.map((region) => region.shape);
}

function roomPlacementGhostModel({ variant, snapshot, asset, anchor, rotation, layer, ignorePlacementId = null }) {
  const blockers = [];
  const span = asset?.metadata?.spanTiles;
  if (!asset) blockers.push('The exact version-pinned asset is unavailable.');
  if (!span) blockers.push('The asset has no authored logical footprint.');
  if (asset?.metadata?.rotationPolicy === 'fixed' && rotation !== 0) blockers.push('This asset has a fixed orientation.');
  const footprint = roomAssetSpan(asset, rotation);
  if (!footprint || !roomPinnedAssetsReady(variant, snapshot)) return { anchor, rotation, footprint: null, asset, layer, allowed: false, message: 'Exact saved Asset geometry is unavailable. Wait for it to load or retry before editing this Room.' };
  const envelope = { x: anchor.x, y: anchor.y, width: footprint.width, height: footprint.height };
  const inBounds = anchor.x >= 0 && anchor.y >= 0
    && anchor.x + footprint.width <= variant.width && anchor.y + footprint.height <= variant.height;
  if (!inBounds) blockers.push('The rotated logical footprint exceeds the room bounds.');
  if (inBounds) {
    const cells = [];
    for (let y = anchor.y; y < anchor.y + footprint.height; y += 1) {
      for (let x = anchor.x; x < anchor.x + footprint.width; x += 1) cells.push(roomCellKind(variant, x, y));
    }
    if (cells.includes('VOID')) blockers.push('The logical footprint crosses an outside-room cell.');
    if (layer === 'SET_DRESSING' && cells.includes('BLOCKED')) blockers.push('Set dressing cannot occupy a blocked room cell.');
  }
  let candidateCollisions;
  try { candidateCollisions = roomPlacementBlockingShapes(asset, anchor, rotation); }
  catch (error) { return { anchor, rotation, footprint, asset, layer, allowed: false, message: error.message }; }
  for (const placement of variant.placements.filter(({ placementId }) => placementId !== ignorePlacementId)) {
    const otherAsset = exactRoomAsset(placement, snapshot);
    const otherFootprint = roomAssetSpan(otherAsset, placement.rotation);
    const otherEnvelope = { x: placement.anchor.x, y: placement.anchor.y, width: otherFootprint.width, height: otherFootprint.height };
    if (layer === 'SET_DRESSING' && placement.layer === 'SET_DRESSING' && roomRectsIntersect(envelope, otherEnvelope)) {
      blockers.push(`The logical footprint overlaps placement ${placement.placementId}.`);
      break;
    }
    let otherCollisions;
    try { otherCollisions = roomPlacementBlockingShapes(otherAsset, placement.anchor, placement.rotation); }
    catch (error) { blockers.push(error.message); break; }
    const pairs = candidateCollisions.flatMap((left) => otherCollisions.map((right) => classifyBlockingPair(left, right)));
    if (pairs.includes('UNSUPPORTED')) { blockers.push('Studio cannot yet verify overlapping nonrectangular blocking across these placement layers.'); break; }
    if (pairs.includes('INTERSECTS')) {
      blockers.push(`Authored collision geometry overlaps placement ${placement.placementId}.`);
      break;
    }
  }
  for (const connector of variant.connectors) {
    const geometry = connectorGeometry(connector, variant);
    const clearance = { x: geometry.left, y: geometry.top, width: geometry.width, height: geometry.height };
    if (candidateCollisions.some((shape) => shapeIntersectsRect(shape, clearance))) {
      blockers.push(`Authored collision geometry blocks connector ${connector.connectorId}.`);
      break;
    }
  }
  return {
    anchor, rotation, footprint, asset, layer,
    allowed: blockers.length === 0,
    message: blockers[0] ?? 'No blocking issue is visible in this advisory preflight.',
  };
}

function currentRoomPlacementGhost() {
  const variant = displayedRoomVariant();
  if (!variant || !roomPinnedAssetsReady(variant)) return null;
  const pending = state.roomUi.pendingPlacementAdd;
  if (pending) {
    const asset = currentAssetLibrary().assets.find((candidate) => candidate.assetId === pending.assetId
      && candidate.assetVersion === pending.assetVersion && candidate.metadataVersion === pending.metadataVersion) ?? null;
    return { ...roomPlacementGhostModel({
      variant, snapshot: state.project.snapshot, asset, anchor: pending.anchor,
      rotation: pending.rotation, layer: pending.layer,
    }), pendingRecovery: true };
  }
  const gesture = state.roomUi.placementGesture;
  if (gesture) {
    const placement = variant.placements.find(({ placementId }) => placementId === gesture.placementId);
    const asset = placement ? exactRoomAsset(placement) : null;
    const model = roomPlacementGhostModel({
      variant, snapshot: state.project.snapshot, asset, anchor: gesture.anchor,
      rotation: gesture.rotation, layer: placement?.layer, ignorePlacementId: gesture.placementId,
    });
    return gesture.outsideBoard
      ? { ...model, allowed: false, message: 'Release inside the room board, or cancel the drag.' }
      : model;
  }
  if (!state.roomUi.selectedPaletteAssetId || !state.roomUi.placementHover) return null;
  const asset = exactSelectedRoomPaletteAsset();
  return roomPlacementGhostModel({
    variant, snapshot: state.project.snapshot, asset, anchor: state.roomUi.placementHover,
    rotation: state.roomUi.placementRotation,
    layer: asset?.kind === 'surface' ? 'STRUCTURAL_SURFACE' : 'SET_DRESSING',
  });
}

function renderRoomPlacementGhost(model) {
  const ghost = document.createElement('div'); ghost.className = 'room-placement-ghost';
  ghost.dataset.allowed = String(model.allowed); ghost.setAttribute('aria-hidden', 'true');
  if (model.pendingRecovery) ghost.dataset.pendingRecovery = 'true';
  ghost.style.left = `calc(${model.anchor.x} * var(--room-cell))`; ghost.style.top = `calc(${model.anchor.y} * var(--room-cell))`;
  ghost.style.width = `calc(${model.footprint.width} * var(--room-cell))`; ghost.style.height = `calc(${model.footprint.height} * var(--room-cell))`;
  const cue = document.createElement('strong'); cue.textContent = model.allowed ? '✓ placement ghost' : '× blocked placement ghost';
  const label = document.createElement('span'); label.textContent = `${model.asset?.name ?? 'Missing asset'} · ${model.anchor.x},${model.anchor.y} · ${model.rotation}°`;
  const reason = document.createElement('small'); reason.textContent = `${model.message} Server validation remains authoritative.`;
  ghost.append(cue, label, reason); return ghost;
}

function updateRoomPlacementGhostDom() {
  if (state.workspace !== 'rooms') return;
  const board = elements['workspace-content'].querySelector('[data-room-board]'); if (!board) return;
  board.querySelector('.room-placement-ghost')?.remove();
  const model = currentRoomPlacementGhost();
  if (model?.footprint) board.append(renderRoomPlacementGhost(model));
  const hint = elements['workspace-content'].querySelector('.room-canvas-hint');
  const { variant } = currentRoomVariant();
  if (hint && variant) hint.textContent = roomCanvasHintText(variant, model);
}

function roomCanvasHintText(variant, ghost = currentRoomPlacementGhost()) {
  if (state.roomUi.activeTool === 'SURFACE') return 'Paint replaces Surfaces. In Fill, click cells or drag a rectangle; Shift-drag adds an area. Preview before applying. Orange cells contain overlaps.';
  if (variant.lifecycle !== 'DRAFT') return `${variant.lifecycle} versions are read-only. Fork a FINAL version to continue authoring.`;
  if (state.roomUi.activeTool.startsWith('PAINT_')) return 'Click a cell, or focus it and press Enter/Space, to paint the active class. Save changes keeps all Room edits; Discard changes restores the saved Room. Artwork is dimmed while painting, not removed.';
  if (state.roomUi.pendingPlacementAdd) return `Placement at ${state.roomUi.pendingPlacementAdd.anchor.x},${state.roomUi.pendingPlacementAdd.anchor.y} is not yet confirmed. Choose that same cell again to retry safely; Studio will not create a duplicate.`;
  if (state.roomUi.placementGesture) return `${ghost?.allowed ? '✓' : '×'} ${ghost?.message ?? 'Drag the placement to a snapped cell.'} Server validation remains authoritative.`;
  if (state.roomUi.selectedPlacementId) return 'Drag the selected placement, use the arrow keys, press R to rotate, or Delete to remove it. Inspector controls remain available.';
  if (state.roomUi.selectedPaletteAssetId) return ghost
    ? `${ghost.allowed ? '✓' : '×'} ${ghost.message} Press R to rotate; Escape cancels. Server validation remains authoritative.`
    : 'Point to or focus a cell to inspect the exact rotated placement ghost. Press R to rotate or Escape to cancel.';
  if (state.roomUi.activeTool === 'ENTRANCE') return 'Choose an existing entrance on the canvas, or add one with the tool options.';
  if (state.roomUi.activeTool === 'SURFACE') return 'Choose an exact-version surface in the tool options, then place it on as many free canvas cells as needed.';
  if (state.roomUi.activeTool === 'PROP') return 'Choose a prop or item in the tool options to arm it immediately, then place copies on free canvas cells.';
  if (state.roomUi.activeTool === 'CLEAR') return 'Choose a prop or surface on the canvas to remove it. Studio asks for confirmation before changing the room.';
  return 'To change a cell: choose Room floor, Outside room or Blocked in room on the left, then click the cell. To move an asset: choose Select, then drag it. Hover or select an asset or entrance to see its label.';
}

function roomControl(label, value, dataset = {}) {
  const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
  button.className = 'secondary'; button.dataset.roomControl = value;
  Object.assign(button.dataset, dataset);
  return button;
}

function roomStatusPill(value) {
  const pill = document.createElement('span'); pill.className = 'status-pill'; pill.dataset.roomLifecycle = value;
  pill.textContent = { DRAFT: 'Editable', VALIDATED: 'Ready to finish', FINAL: 'Final' }[value] ?? value;
  return pill;
}

function roomField(labelText, input) {
  const label = document.createElement('label'); const text = document.createElement('span');
  text.textContent = labelText; label.append(text, input); return label;
}

function roomCreationBlockedReason() {
  if (roomMoveTools.hasPending()) return 'Save or discard all Room changes before creating a room or template.';
  if (state.roomUi.pendingPlacementAdd) return 'Resolve the unconfirmed placement before creating a room or template.';
  if (state.roomUi.placementGesture || state.roomUi.canvasPan) return 'Finish or cancel the current canvas gesture before creating a room or template.';
  if (state.roomUi.shapeDraft?.dirty) return 'Save or discard the room shape draft before creating a room or template.';
  if (state.roomUi.dirty) return 'Save or discard the room review choices before creating a room or template.';
  return null;
}

function createRoomNavigationState(projectId = null) {
  return { projectId, route: 'list', tab: 'rooms', search: { rooms: '', templates: '' }, status: 'all', kind: 'all',
    templateId: null, templateVersion: null, creation: null, origin: null, listContext: null, dom: null, lastCreated: null };
}

function roomNavigationKey() {
  const nav = state.roomNavigation;
  return `${state.project?.projectId}:${nav.route}:${nav.tab}:${nav.templateId ?? ''}`;
}

function captureRoomNavigationDom() {
  const root = elements['workspace-content'];
  if (state.workspace !== 'rooms' || !root.dataset.roomsRoute || state.roomNavigation.route === 'editor') return null;
  const active = document.activeElement;
  return { key: root.dataset.roomsRoute, x: window.scrollX, y: window.scrollY,
    action: active?.dataset.roomNavAction, id: active?.dataset.roomNavId, filter: active?.dataset.roomNavFilter,
    field: active?.closest('[data-room-form]') ? active.name : null,
    start: Number.isInteger(active?.selectionStart) ? active.selectionStart : null,
    end: Number.isInteger(active?.selectionEnd) ? active.selectionEnd : null };
}

function restoreRoomNavigationDom(saved) {
  if (!saved || saved.key !== roomNavigationKey() || state.workspace !== 'rooms') return;
  const controls = [...elements['workspace-content'].querySelectorAll('button,input,select,textarea')];
  const active = controls.find(control => saved.field ? control.name === saved.field
    : saved.filter ? control.dataset.roomNavFilter === saved.filter
      : saved.action && control.dataset.roomNavAction === saved.action && control.dataset.roomNavId === saved.id);
  active?.focus({ preventScroll: true });
  if (active && saved.start !== null && typeof active.setSelectionRange === 'function') active.setSelectionRange(saved.start, saved.end);
  window.scrollTo(saved.x, saved.y);
}

function askRoomCreationDiscard(onDiscard) {
  if (document.querySelector('[data-room-creation-discard]')) return;
  const creation = state.roomNavigation.creation, projectId = state.project?.projectId, active = document.activeElement;
  const dialog = document.createElement('dialog'); dialog.className = 'room-navigation-discard'; dialog.dataset.roomCreationDiscard = 'true';
  const title = document.createElement('h2'); title.id = 'room-discard-title'; title.textContent = 'Discard this unfinished form?';
  dialog.setAttribute('aria-labelledby', title.id);
  const copy = document.createElement('p'); copy.textContent = 'Your entered details have not been submitted. Saved rooms and templates stay unchanged.';
  const actions = document.createElement('div'); actions.className = 'room-navigation-actions';
  const keep = document.createElement('button'); keep.type = 'button'; keep.textContent = 'Keep editing'; keep.autofocus = true;
  const discard = document.createElement('button'); discard.type = 'button'; discard.className = 'secondary'; discard.textContent = 'Discard form';
  keep.addEventListener('click', () => dialog.close());
  discard.addEventListener('click', () => {
    if (state.project?.projectId !== projectId || state.roomNavigation.creation !== creation || state.roomMutationPending) { dialog.close(); return; }
    state.roomNavigation.creation = null; dialog.close(); onDiscard?.();
  });
  dialog.addEventListener('close', () => { dialog.remove(); if (active?.isConnected) active.focus({ preventScroll: true }); }, { once: true });
  actions.append(keep, discard); dialog.append(title, copy, actions); document.body.append(dialog); dialog.showModal();
}

function mayLeaveRoomNavigation(onDiscard = null) {
  if (roomMoveTools.hasPending()) { showToast('Save or discard all Room changes before leaving. Your draft stays here.'); return false; }
  if (roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isLocked()) { showToast('Resolve the current Surface save and queued clicks before leaving this room.'); return false; }
  if (state.roomMutationPending) return false;
  if (state.roomUi.pendingPlacementAdd) { showToast('Resolve the unconfirmed placement at its original cell before leaving this room.'); return false; }
  if (state.roomUi.placementGesture || state.roomUi.canvasPan) { showToast('Finish or cancel the canvas gesture before leaving this room.'); return false; }
  const creation = state.roomNavigation.creation;
  if (creation?.attempt) { showToast('Creation is not yet confirmed. Retry the same creation request before leaving; it cannot create a duplicate.'); return false; }
  if (creation && JSON.stringify(creation.values) !== creation.initial) { askRoomCreationDiscard(onDiscard); return false; }
  if ((state.roomUi.shapeDraft?.dirty || state.roomUi.dirty)
      && !window.confirm('Discard the unsaved room draft and return to the room list? Saved room content stays unchanged.')) return false;
  if (state.roomUi.shapeDraft?.dirty || state.roomUi.dirty) {
    const selected = state.roomUi.selectedRoomVariantId;
    resetRoomUiProjectContext(); state.roomUi.selectedRoomVariantId = selected;
  }
  return true;
}

function roomNavigate(action, id, version) {
  if (state.roomMutationPending) return;
  const nav = state.roomNavigation, library = currentRoomLibrary();
  if (action === 'clear-filters') {
    nav.search[nav.tab] = ''; if (nav.tab === 'rooms') nav.status = 'all'; else nav.kind = 'all';
    renderWorkspace(); return;
  }
  if (action === 'tab') {
    if (!['rooms', 'templates'].includes(id) || nav.route !== 'list') return;
    nav.tab = id; renderWorkspace();
    [...elements['workspace-content'].querySelectorAll('[data-room-nav-action="tab"]')].find(button => button.dataset.roomNavId === id)?.focus({ preventScroll: true }); return;
  }
  if (!mayLeaveRoomNavigation(() => roomNavigate(action, id, version))) return;
  if (action === 'back') {
    const origin = nav.origin;
    nav.creation = null;
    nav.route = origin?.route === 'template' ? 'template' : 'list';
    nav.templateId = origin?.templateId ?? null; nav.templateVersion = origin?.templateVersion ?? null; nav.origin = null;
    cancelRoomPreviewLoad(); state.roomUi.view = 'editor';
    renderWorkspace(); restoreRoomNavigationDom(nav.route === 'list' ? nav.listContext : origin?.dom); return;
  }
  if (nav.route === 'list') nav.listContext = captureRoomNavigationDom();
  const origin = { route: nav.route, templateId: nav.templateId, templateVersion: nav.templateVersion, dom: captureRoomNavigationDom() };
  if (action === 'open-room') {
    if (!library.variants.some(entry => entry.roomVariantId === id)) return;
    if (state.roomUi.selectedRoomVariantId !== id) resetRoomUiProjectContext();
    state.roomUi.selectedRoomVariantId = id; state.roomUi.view = 'editor';
    nav.route = 'editor'; nav.tab = 'rooms'; nav.origin = null; nav.creation = null;
  } else if (action === 'view-template') {
    nav.route = 'template'; nav.templateId = id; nav.templateVersion = version; nav.origin = null;
  } else if (['new-room', 'from-template', 'new-template'].includes(action)) {
    const blocked = roomCreationBlockedReason(); if (blocked) { showToast(blocked); return; }
    const templateId = id ?? library.archetypes[0]?.roomArchetypeId;
    const templates = library.archetypes.filter(entry => entry.roomArchetypeId === templateId).sort((a, b) => b.version - a.version);
    const template = version == null ? templates[0] : templates.find(entry => entry.version === version);
    if (action !== 'new-template' && !template) { showToast('Create a room template first. It supplies the reusable size and placement rules.'); return; }
    nav.route = action === 'new-template' ? 'create-template' : 'create-room'; nav.origin = origin;
    const values = { displayName: '', kind: 'room', roomArchetypeId: template?.roomArchetypeId ?? '',
      width: String(action === 'new-template' ? 10 : template.dimensionPolicy.width.preferred),
      height: String(action === 'new-template' ? 8 : template.dimensionPolicy.height.preferred) };
    nav.creation = { values, initial: JSON.stringify(values), templateVersion: template?.version ?? null };
  } else return;
  renderWorkspace(); window.scrollTo(0, 0);
  (elements['workspace-content'].querySelector('[data-room-form] input')
    ?? elements['workspace-content'].querySelector('.room-header h2, h1, h2'))?.focus({ preventScroll: true });
}

function roomNavigationBack() {
  const nav = state.roomNavigation, template = currentRoomLibrary().archetypes.find(entry => entry.roomArchetypeId === nav.origin?.templateId);
  const button = document.createElement('button'); button.type = 'button'; button.className = 'studio-back-button secondary';
  button.dataset.roomNavAction = 'back'; button.textContent = `Back to ${nav.origin?.route === 'template' ? template?.displayName ?? 'template' : nav.route === 'editor' || nav.tab === 'rooms' ? 'Rooms' : 'Templates'}`;
  button.addEventListener('click', () => roomNavigate('back')); return button;
}

function renderRoomNavigation(library) {
  const nav = state.roomNavigation;
  if (nav.route === 'list') return renderRoomsCollection({ document, library, ui: nav, onAction: roomNavigate,
    onFilter: (name, value) => {
      const dom = captureRoomNavigationDom();
      if (name === 'search') nav.search[nav.tab] = value;
      else if (name === 'status') nav.status = value;
      else if (name === 'kind') nav.kind = value;
      renderWorkspace(); restoreRoomNavigationDom(dom);
    } });
  const fragment = document.createDocumentFragment(); fragment.append(roomNavigationBack());
  if (nav.route === 'template') {
    const template = library.archetypes.find(entry => entry.roomArchetypeId === nav.templateId && (nav.templateVersion == null || entry.version === nav.templateVersion));
    fragment.append(template ? renderRoomTemplateDetail({ document, template, onAction: roomNavigate })
      : emptyState('Template unavailable', 'Return to Rooms and choose a saved template.')); return fragment;
  }
  const isTemplate = nav.route === 'create-template', creation = nav.creation;
  if (!creation) { fragment.append(emptyState('Creation form unavailable', 'Return to Rooms to start a new form.')); return fragment; }
  const panel = document.createElement('section'); panel.className = 'room-navigation-form';
  panel.append(sectionHeading(isTemplate ? 'New template' : 'New room', isTemplate
    ? 'Save reusable size and placement rules. A template contains no placed furniture.' : 'Start a separate editable room from a saved template.'));
  const form = renderRoomCreation(library).querySelector(`[data-room-form="${isTemplate ? 'archetype' : 'variant'}"]`);
  for (const control of form.elements) if (control.name in creation.values) control.value = creation.values[control.name];
  if (!isTemplate) {
    const select = form.elements.namedItem('roomArchetypeId');
    select.selectedIndex = [...select.options].findIndex(option => option.value === creation.values.roomArchetypeId
      && Number(option.dataset.version) === creation.templateVersion);
  }
  for (const input of form.querySelectorAll('input[type="number"]')) { input.required = true; input.step = '1'; }
  const help = document.createElement('p'); help.className = 'room-navigation-consequence'; help.dataset.roomCreationConsequence = 'true';
  const template = library.archetypes.find(entry => entry.roomArchetypeId === creation.values.roomArchetypeId && entry.version === creation.templateVersion);
  help.textContent = isTemplate ? 'Create template saves rules only. It does not create or change any room.'
    : `Create room saves a new empty Draft with ${template?.kind === 'hallway' ? 'west and east entrances' : 'a north entrance'}. It opens immediately. Existing rooms and their furniture stay unchanged; nothing is published.`;
  if (!isTemplate && (!template || template.version !== creation.templateVersion)) {
    help.textContent = 'The selected template changed or is unavailable. Choose a current template again before creating the room.';
    form.querySelector('button[type="submit"]').disabled = true;
  }
  if (creation.attempt) {
    for (const input of form.querySelectorAll('input,select')) input.disabled = true;
    const submit = form.querySelector('button[type="submit"]'); submit.textContent = 'Retry same creation'; submit.disabled = state.roomMutationPending;
    help.textContent = 'Creation is not yet confirmed. Retry sends the identical original request, including its name, template and dimensions, so it cannot create a duplicate. Keep this page open until the saved result is confirmed.';
  }
  panel.append(form, help); fragment.append(panel); return fragment;
}

function openCreatedRoom(projectId, roomVariantId) {
  if (state.project?.projectId !== projectId) return false;
  const entry = currentRoomLibrary().variants.find((candidate) => candidate.roomVariantId === roomVariantId);
  if (!exactRoomHead(entry)) {
    showToast('The new room could not be opened from the saved project. Reload before continuing; your previous room remains selected.'); return false;
  }
  resetRoomUiProjectContext();
  state.roomUi.selectedRoomVariantId = roomVariantId;
  state.roomNavigation.route = 'editor'; state.roomNavigation.tab = 'rooms'; state.roomNavigation.creation = null; state.roomNavigation.origin = null;
  state.roomNavigation.lastCreated = { tab: 'rooms', id: roomVariantId, name: exactRoomHead(entry).displayName };
  // Selection and its fresh DOM become visible together; old room context is not restored.
  renderWorkspace();
  const selector = elements['workspace-content'].querySelector('[data-room-variant-select]');
  if (selector?.value === roomVariantId) {
    selector.focus({ preventScroll: true });
    selector.closest('.room-header')?.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
  return true;
}

function renderRoomCreation(library) {
  const wrapper = document.createElement('div'); wrapper.className = 'room-creation';
  const firstRoom = library.variants.length === 0;
  const blockedReason = roomCreationBlockedReason();
  const introduction = document.createElement('p'); introduction.className = 'room-selection-summary';
  introduction.textContent = blockedReason ?? (firstRoom
    ? library.archetypes.length ? 'Choose a template and name your first room below.' : 'Start with a room template. It saves reusable size and placement defaults; then create your first room from it.'
    : 'Create another room from a saved template, or add a reusable room template.');
  wrapper.append(introduction);
  const archetype = document.createElement('details'); archetype.open = firstRoom && library.archetypes.length === 0;
  const archetypeSummary = document.createElement('summary'); archetypeSummary.textContent = 'New room template';
  const archetypeForm = document.createElement('form'); archetypeForm.dataset.roomForm = 'archetype'; archetypeForm.className = 'room-form';
  const archetypeName = document.createElement('input'); archetypeName.name = 'displayName'; archetypeName.required = true; archetypeName.maxLength = 160; archetypeName.placeholder = 'Domestic chamber';
  const kind = document.createElement('select'); kind.name = 'kind';
  for (const value of ['room', 'hallway']) { const option = document.createElement('option'); option.value = value; option.textContent = value; kind.append(option); }
  const width = document.createElement('input'); width.type = 'number'; width.name = 'width'; width.min = '3'; width.max = '64'; width.value = '10';
  const height = document.createElement('input'); height.type = 'number'; height.name = 'height'; height.min = '3'; height.max = '64'; height.value = '8';
  const submitArchetype = document.createElement('button'); submitArchetype.type = 'submit'; submitArchetype.textContent = 'Create template'; submitArchetype.disabled = Boolean(blockedReason);
  archetypeForm.append(roomField('Name', archetypeName), roomField('Kind', kind), roomField('Preferred width', width), roomField('Preferred height', height), submitArchetype);
  archetype.append(archetypeSummary, archetypeForm); wrapper.append(archetype);

  const variant = document.createElement('details'); variant.open = firstRoom && library.archetypes.length > 0;
  const variantSummary = document.createElement('summary'); variantSummary.textContent = 'New room / hallway';
  const variantForm = document.createElement('form'); variantForm.dataset.roomForm = 'variant'; variantForm.className = 'room-form';
  const variantName = document.createElement('input'); variantName.name = 'displayName'; variantName.required = true; variantName.maxLength = 160; variantName.placeholder = 'North chamber';
  const archetypeSelect = document.createElement('select'); archetypeSelect.name = 'roomArchetypeId'; archetypeSelect.required = true;
  for (const candidate of library.archetypes) {
    const option = document.createElement('option'); option.value = candidate.roomArchetypeId;
    option.textContent = `${candidate.displayName} · ${candidate.kind} · v${candidate.version}`; option.dataset.version = String(candidate.version);
    archetypeSelect.append(option);
  }
  const variantWidth = document.createElement('input'); variantWidth.type = 'number'; variantWidth.name = 'width'; variantWidth.min = '3'; variantWidth.max = '64'; variantWidth.value = String(library.archetypes[0]?.dimensionPolicy?.width?.preferred ?? 10);
  const variantHeight = document.createElement('input'); variantHeight.type = 'number'; variantHeight.name = 'height'; variantHeight.min = '3'; variantHeight.max = '64'; variantHeight.value = String(library.archetypes[0]?.dimensionPolicy?.height?.preferred ?? 8);
  const submitVariant = document.createElement('button'); submitVariant.type = 'submit'; submitVariant.textContent = 'Create room'; submitVariant.disabled = library.archetypes.length === 0 || Boolean(blockedReason);
  variantForm.append(roomField('Name', variantName), roomField('Room template', archetypeSelect), roomField('Width', variantWidth), roomField('Height', variantHeight), submitVariant);
  variant.append(variantSummary, variantForm); wrapper.append(variant);
  return wrapper;
}

function renderRoomPalette(variant, snapshot, { kinds = null } = {}) {
  const panel = document.createElement('section'); panel.className = 'room-panel room-palette';
  const heading = document.createElement('div'); heading.className = 'room-panel-heading';
  const title = document.createElement('h3'); title.textContent = 'Asset palette';
  const count = document.createElement('small');
  const search = document.createElement('input'); search.type = 'search'; search.placeholder = 'Filter assets'; search.value = state.roomUi.paletteSearch;
  search.dataset.roomPaletteSearch = 'true'; search.dataset.roomControl = 'palette-search'; search.dataset.roomFocusKey = 'room-palette-search'; search.setAttribute('aria-label', 'Filter room asset palette');
  const needle = state.roomUi.paletteSearch.trim().toLocaleLowerCase('en-US');
  const assets = currentAssetLibrary(snapshot).assets.filter((asset) => (
    (!kinds || kinds.includes(asset.kind))
    && (!needle || [asset.name, asset.assetId, ...(asset.metadata?.tags ?? [])]
      .some((value) => String(value).toLocaleLowerCase('en-US').includes(needle)))
  ));
  count.textContent = `${assets.length} exact-version assets`;
  heading.append(title, count); panel.append(heading, search);
  const list = document.createElement('div'); list.className = 'room-palette-list'; list.dataset.roomScroll = 'palette';
  for (const asset of assets) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'room-palette-item';
    button.dataset.roomControl = 'palette-asset'; button.dataset.paletteAssetId = asset.assetId;
    button.dataset.roomFocusKey = `room-palette-${asset.assetId}`;
    button.dataset.selected = String(state.roomUi.selectedPaletteAssetId === asset.assetId);
    button.disabled = variant.lifecycle !== 'DRAFT';
    const preview = safeV2Preview(asset); const copy = document.createElement('span');
    const name = document.createElement('strong'); name.textContent = asset.name;
    const metadata = document.createElement('small');
    metadata.textContent = `${asset.kind} · ${asset.metadata?.spanTiles?.width ?? '?'}×${asset.metadata?.spanTiles?.height ?? '?'} · A${asset.assetVersion}/M${asset.metadataVersion}`;
    copy.append(name, metadata); button.append(preview, copy); list.append(button);
  }
  if (!assets.length) list.append(emptyState('No placeable assets', 'Create an asset from a saved slice in Assets, review and apply it, then return here. Draft assets can be placed in a draft room.'));
  panel.append(list); return panel;
}

function renderRoomPlacementPreview(variant, snapshot) {
  const asset = currentAssetLibrary(snapshot).assets.find(({ assetId }) => assetId === state.roomUi.previewAssetId);
  const section = document.createElement('section'); section.className = 'room-placement-preview room-panel';
  if (!asset) {
    section.append(sectionHeading('Placement preview', 'Select a prop or item from the palette. Its exact image and authored placement rules appear here, and the asset is armed immediately when its image is ready.'));
    return section;
  }
  section.append(sectionHeading(asset.name, 'The selected exact asset remains active so you can place multiple copies. Rotation changes apply to the active placement ghost.'));
  const preview = usefulAssetPreview(asset, { previewKey: `room:${asset.assetId}` }); section.append(preview);
  const actions = document.createElement('div'); actions.className = 'room-preview-actions';
  const active = document.createElement('p'); active.className = 'room-placement-active'; active.setAttribute('role', 'status');
  active.textContent = exactSelectedRoomPaletteAsset(snapshot)?.assetId === asset.assetId
    ? 'Ready to place · choose one or more free room cells.'
    : variant.lifecycle !== 'DRAFT' ? `${variant.lifecycle} room versions are read-only.` : 'Exact image is not ready; placement remains disabled.';
  const close = roomControl('Choose another asset', 'close-preview-asset'); actions.append(active, close); section.append(actions);
  return section;
}

function connectorGeometry(connector, variant) {
  const horizontal = connector.side === 'north' || connector.side === 'south';
  const clearance = connector.clearanceInside;
  if (horizontal) return {
    left: connector.offset, top: connector.side === 'north' ? 0 : variant.height - clearance,
    width: connector.width, height: Math.max(clearance, 0.18), side: connector.side,
  };
  return {
    left: connector.side === 'west' ? 0 : variant.width - clearance, top: connector.offset,
    width: Math.max(clearance, 0.18), height: connector.width, side: connector.side,
  };
}

function renderRoomPlacement(placement, snapshot) {
  const asset = exactRoomAsset(placement, snapshot); const span = roomAssetSpan(asset, placement.rotation);
  if (!span) return null;
  const placed = document.createElement('button'); placed.type = 'button'; placed.className = `room-placement ${placement.layer.toLowerCase()}`;
  placed.dataset.roomControl = 'placement-select'; placed.dataset.placementId = placement.placementId;
  placed.dataset.roomFocusKey = `room-placement-${placement.placementId}`;
  placed.dataset.selected = String(state.roomUi.selectedPlacementId === placement.placementId);
  placed.dataset.spatial = String(Boolean(asset?.metadata?.spatial));
  placed.dataset.roomVisualKey = `${placement.assetId}:${placement.assetVersion}:${placement.metadataVersion}:${placement.rotation}`;
  placed.dataset.roomPositionKey = `${placement.anchor.x}:${placement.anchor.y}:${placement.rotation}`;
  placed.style.left = `calc(${placement.anchor.x} * var(--room-cell))`; placed.style.top = `calc(${placement.anchor.y} * var(--room-cell))`;
  placed.style.width = `calc(${span.width} * var(--room-cell))`; placed.style.height = `calc(${span.height} * var(--room-cell))`;
  if (asset) placed.append(roomPlacementVisual(asset, placement.rotation));
  const label = document.createElement('span'); label.className = 'room-placement-label'; label.textContent = asset?.name ?? placement.assetId; placed.append(label);
  placed.title = `${label.textContent} · ${span.width}×${span.height} occupied cells · ${placement.rotation}°`;
  placed.setAttribute('aria-label', `${label.textContent} at ${placement.anchor.x}, ${placement.anchor.y}, rotation ${placement.rotation}`);
  return placed;
}

function renderRoomCanvas(variant, snapshot) {
  variant = roomMoveTools.project(variant);
  const panel = document.createElement('section'); panel.className = 'room-canvas-panel room-panel';
  const toolbar = document.createElement('div'); toolbar.className = 'room-canvas-toolbar';
  const origin = document.createElement('strong'); origin.textContent = `Origin 0,0 · ${variant.width}×${variant.height}`;
  const zoom = document.createElement('div'); zoom.className = 'room-zoom';
  const fit = roomControl('Fit', 'zoom', { roomZoom: 'fit' }); fit.dataset.selected = String(state.roomUi.zoom === 'fit'); fit.dataset.roomFocusKey = 'room-zoom-fit';
  const slider = document.createElement('input'); slider.type = 'range'; slider.min = '100'; slider.max = '1000'; slider.step = '25'; slider.value = String(state.roomUi.zoomPercent); slider.dataset.roomZoomSlider = ''; slider.dataset.roomFocusKey = 'room-zoom-slider'; slider.setAttribute('aria-label', 'Canvas zoom from 100 to 1000 percent');
  const zoomValue = document.createElement('output'); zoomValue.dataset.roomZoomValue = ''; zoomValue.value = `${state.roomUi.zoomPercent}%`; zoomValue.textContent = `${state.roomUi.zoomPercent}%`;
  zoom.append(fit, slider, zoomValue);
  toolbar.append(origin, zoom);
  if (state.roomUi.selectedPaletteAssetId && state.roomUi.activeTool !== 'SURFACE') {
    const rotateGhost = roomControl(`Rotate ghost · ${state.roomUi.placementRotation}°`, 'rotate-placement-ghost');
    rotateGhost.dataset.roomFocusKey = 'room-rotate-placement-ghost'; toolbar.append(rotateGhost);
  }
  panel.append(toolbar);
  const scroll = document.createElement('div'); scroll.className = 'room-canvas-scroll'; scroll.dataset.roomScroll = 'canvas';
  const board = document.createElement('div'); board.className = 'room-board'; board.dataset.roomBoard = 'true';
  if (state.roomUi.activeTool.startsWith('PAINT_')) board.dataset.shapeEditing = 'true';
  if (state.roomUi.selectedPaletteAssetId) board.dataset.assetPlacementEditing = 'true';
  if (state.roomUi.pendingPlacementAdd) board.dataset.pendingPlacementRecovery = 'true';
  if (state.roomUi.activeTool === 'CLEAR') board.dataset.eraseEditing = 'true';
  const cellSize = state.roomUi.zoom === 'fit' ? 28 : Math.round(38 * state.roomUi.zoomPercent / 100);
  board.dataset.zoomMode = state.roomUi.zoom;
  board.style.setProperty('--room-width', String(variant.width)); board.style.setProperty('--room-height', String(variant.height));
  board.style.setProperty('--room-cell', `${cellSize}px`);
  const grid = document.createElement('div'); grid.className = 'room-cell-grid';
  for (let y = 0; y < variant.height; y += 1) {
    for (let x = 0; x < variant.width; x += 1) {
      const cell = document.createElement('button'); cell.type = 'button'; cell.className = 'room-cell';
      cell.dataset.roomControl = 'cell'; cell.dataset.x = String(x); cell.dataset.y = String(y);
      cell.dataset.roomFocusKey = `room-cell-${x}-${y}`;
      const kind = roomCellKind(variant, x, y); cell.dataset.cellKind = kind;
      const label = kind === 'VOID' ? 'Outside room' : kind === 'BLOCKED' ? 'Blocked room cell' : 'Room floor';
      cell.setAttribute('aria-label', `Cell ${x}, ${y}: ${label}`); const coordinate = document.createElement('span'); coordinate.textContent = `${x},${y}`;
      const stateLabel = document.createElement('small'); stateLabel.textContent = kind === 'VOID' ? 'OUTSIDE' : kind === 'BLOCKED' ? 'BLOCKED' : 'FLOOR';
      cell.append(coordinate, stateLabel); grid.append(cell);
    }
  }
  board.append(grid);
  if (state.roomUi.layers.CONNECTORS) {
    for (const connector of variant.connectors) {
      const geometry = connectorGeometry(connector, variant); const clearance = document.createElement('button');
      clearance.type = 'button'; clearance.className = `room-connector ${geometry.side}`;
      clearance.dataset.roomControl = 'connector-select'; clearance.dataset.connectorId = connector.connectorId;
      clearance.dataset.roomFocusKey = `room-connector-${connector.connectorId}`;
      clearance.dataset.selected = String(state.roomUi.selectedConnectorId === connector.connectorId);
      clearance.style.left = `calc(${geometry.left} * var(--room-cell))`; clearance.style.top = `calc(${geometry.top} * var(--room-cell))`;
      clearance.style.width = `calc(${geometry.width} * var(--room-cell))`; clearance.style.height = `calc(${geometry.height} * var(--room-cell))`;
      const label = document.createElement('span'); label.className = 'room-connector-label'; label.textContent = `${connector.side} entrance`;
      clearance.append(label); clearance.title = `${connector.side} entrance · ${connector.connectorId}`;
      clearance.setAttribute('aria-label', `${connector.side} connector ${connector.connectorId}, clearance ${connector.clearanceInside} cells`);
      board.append(clearance);
    }
  }
  for (const placement of variant.placements) {
    if (!state.roomUi.layers[placement.layer]) continue;
    const placed = renderRoomPlacement(placement, snapshot); if (placed) board.append(placed);
  }
  const ghost = roomPinnedAssetsReady(variant, snapshot) ? currentRoomPlacementGhost() : null; if (ghost?.footprint) board.append(renderRoomPlacementGhost(ghost));
  roomSurfaceTools.decorate(board);
  scroll.append(board); panel.append(scroll);
  const hint = document.createElement('p'); hint.className = 'room-canvas-hint'; hint.setAttribute('role', 'status'); hint.setAttribute('aria-live', 'polite');
  hint.textContent = roomCanvasHintText(variant, ghost);
  panel.append(hint); return panel;
}

function renderRoomLayers() {
  const panel = document.createElement('section'); panel.className = 'room-panel room-layers-panel';
  panel.append(sectionHeading('Layers', 'Show or hide canvas overlays without changing room data.'));
  const layers = document.createElement('div'); layers.className = 'room-layer-controls';
  for (const [value, label] of [['STRUCTURAL_SURFACE', 'Surfaces'], ['SET_DRESSING', 'Set dressing'], ['CONNECTORS', 'Connectors']]) {
    const input = document.createElement('input'); input.type = 'checkbox'; input.checked = state.roomUi.layers[value]; input.dataset.roomLayer = value; input.dataset.roomControl = 'layer';
    input.dataset.roomFocusKey = `room-layer-${value}`;
    layers.append(roomField(label, input));
  }
  panel.append(layers); return panel;
}

function renderRoomFindings(variant) {
  variant = currentRoomVariant().variant ?? variant;
  const section = document.createElement('section'); section.className = 'room-findings';
  const title = document.createElement('h3'); title.textContent = `Saved findings · ${findingSummary(variant.findings)}`; section.append(title);
  const guidance = document.createElement('p'); guidance.className = 'room-findings-guidance';
  guidance.textContent = roomMoveTools.hasPending()
    ? `Unsaved changes have not been fully checked. These findings describe saved room v${variant.version}, not this draft. Save changes checks the complete draft before saving.`
    : `These findings belong to exact saved room v${variant.version}. Choose a linked target to locate it; no automatic fix or acceptance is performed.`;
  section.append(guidance);
  const list = document.createElement('ul'); list.className = 'asset-findings'; list.dataset.roomScroll = 'findings';
  if (!variant.findings.length) { const clear = document.createElement('li'); clear.className = 'clear'; clear.textContent = 'No current findings.'; list.append(clear); }
  for (const finding of variant.findings) {
    const focusKey = roomFindingFocusKey(variant.roomVariantId, variant.version, finding.findingId);
    const selected = state.roomUi.selectedFinding?.projectId === state.project?.projectId
      && state.roomUi.selectedFinding.roomVariantId === variant.roomVariantId
      && state.roomUi.selectedFinding.roomVersion === variant.version
      && state.roomUi.selectedFinding.findingId === finding.findingId;
    const item = document.createElement('li'); item.dataset.severity = finding.severity; item.dataset.findingId = finding.findingId; item.dataset.selected = String(selected);
    const explanation = document.createElement('strong'); explanation.className = 'room-finding-explanation'; explanation.textContent = finding.explanation;
    const targetExists = finding.targetKind === 'roomPlacement'
      ? variant.placements.some(({ placementId }) => placementId === finding.targetId)
      : finding.targetKind === 'roomConnector'
        ? variant.connectors.some(({ connectorId }) => connectorId === finding.targetId) : false;
    if (targetExists) {
      const focus = document.createElement('button'); focus.type = 'button'; focus.className = 'room-finding-link';
      focus.dataset.roomControl = 'finding'; focus.dataset.roomFocusKey = focusKey;
      focus.dataset.findingId = finding.findingId; focus.dataset.targetKind = finding.targetKind; focus.dataset.targetId = finding.targetId;
      focus.textContent = finding.targetKind === 'roomPlacement'
        ? `Show affected placement ${finding.targetId}` : `Show affected connector ${finding.targetId}`;
      if (selected) focus.setAttribute('aria-current', 'true'); item.append(explanation, focus);
    } else {
      const scope = document.createElement('span'); scope.className = 'room-finding-scope';
      scope.textContent = finding.targetKind === 'roomVariant' ? 'Room-wide issue' : 'No navigable saved target';
      item.append(explanation, scope);
    }
    const remediation = document.createElement('p'); remediation.className = 'room-finding-remediation'; remediation.textContent = `Next: ${finding.remediation}`;
    const technical = document.createElement('details'); technical.className = 'room-finding-technical';
    const technicalSummary = document.createElement('summary'); technicalSummary.textContent = 'Technical finding identity';
    const technicalCode = document.createElement('code'); technicalCode.textContent = `${finding.severity} · ${finding.ruleId} · ${finding.path}`;
    technical.append(technicalSummary, technicalCode); item.append(remediation, technical); list.append(item);
  }
  section.append(list); return section;
}

function renderRoomInspector(variant, snapshot) {
  variant = roomMoveTools.project(variant);
  const panel = document.createElement('aside'); panel.className = 'room-panel room-inspector';
  const title = document.createElement('h3'); title.textContent = 'Inspector'; panel.append(title);
  const selected = variant.placements.find(({ placementId }) => placementId === state.roomUi.selectedPlacementId);
  const selectedConnector = variant.connectors.find(({ connectorId }) => connectorId === state.roomUi.selectedConnectorId);
  if (selected) {
    const asset = exactRoomAsset(selected, snapshot); panel.append(copyableCanonical('Placement ID', selected.placementId, `room-placement-${selected.placementId}`));
    const summary = document.createElement('dl'); summary.className = 'property-list room-property-list';
    for (const [key, value] of [['Asset', asset?.name ?? selected.assetId], ['Exact pin', `A${selected.assetVersion}/M${selected.metadataVersion}`], ['Layer', selected.layer], ['Anchor', `${selected.anchor.x}, ${selected.anchor.y}`], ['Rotation', `${selected.rotation}°`]]) {
      const dt = document.createElement('dt'); dt.textContent = key; const dd = document.createElement('dd'); dd.textContent = value; summary.append(dt, dd);
    }
    panel.append(summary);
    const footprint = roomAssetSpan(asset, selected.rotation);
    const visualHint = document.createElement('p'); visualHint.className = 'room-selection-summary';
    visualHint.textContent = footprint
      ? `Occupies ${footprint.width}×${footprint.height} cells. This is one placement, not a separate copy in each cell.`
      : 'The exact saved footprint is unavailable; no replacement geometry is used.';
    if (asset?.metadata?.spatial) visualHint.textContent += ' Artwork can extend beyond the occupied cells; its visible size does not enlarge the footprint.';
    else if (asset?.metadata?.extensions?.['studio.preview.presentation']) visualHint.textContent += ' Here the image is fitted inside its footprint. Studio preview also shows its authored overhang and elevation, so it may look larger there without occupying more cells.';
    panel.append(visualHint);
    const movement = document.createElement('div'); movement.className = 'room-move-controls';
    for (const [label, dx, dy] of [['←', -1, 0], ['↑', 0, -1], ['↓', 0, 1], ['→', 1, 0]]) {
      const control = roomControl(label, 'move-placement', { dx: String(dx), dy: String(dy), placementId: selected.placementId });
      control.dataset.roomFocusKey = `room-move-${selected.placementId}-${dx}-${dy}`;
      movement.append(control);
    }
    movement.append(roomControl('Rotate', 'rotate-placement', { placementId: selected.placementId }), roomControl('Remove', 'remove-placement', { placementId: selected.placementId }));
    for (const control of movement.querySelectorAll('button')) control.disabled = variant.lifecycle !== 'DRAFT';
    panel.append(movement);
  } else if (selectedConnector) {
    panel.append(copyableCanonical('Connector ID', selectedConnector.connectorId, `room-connector-${selectedConnector.connectorId}`));
    const summary = document.createElement('p'); summary.className = 'room-selection-summary';
    summary.textContent = `${selectedConnector.kind} · ${selectedConnector.side} edge · offset ${selectedConnector.offset} · aperture ${selectedConnector.width} · clearance ${selectedConnector.clearanceInside} in / ${selectedConnector.clearanceOutside} out`;
    const remove = roomControl('Remove connector', 'remove-connector', { connectorId: selectedConnector.connectorId });
    remove.disabled = variant.lifecycle !== 'DRAFT'; remove.title = remove.disabled ? `${variant.lifecycle} room versions are read-only.` : 'Remove this entrance in a new room version.';
    panel.append(summary, remove);
  } else {
    const empty = document.createElement('p'); empty.className = 'room-selection-summary'; empty.textContent = 'Select a placement, connector, or linked finding for exact coordinates and controls.'; panel.append(empty);
  }
  const placementDetails = document.createElement('details'); placementDetails.open = true;
  const placementSummaryElement = document.createElement('summary'); placementSummaryElement.textContent = `Structured placements (${variant.placements.length})`;
  const list = document.createElement('ol'); list.className = 'room-placement-list'; list.dataset.roomScroll = 'placements';
  for (const placement of variant.placements) {
    const item = document.createElement('li'); const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
    button.dataset.roomControl = 'placement-select'; button.dataset.placementId = placement.placementId;
    button.textContent = `${placement.placementId} · ${placement.assetId}@${placement.assetVersion}:${placement.metadataVersion} · (${placement.anchor.x},${placement.anchor.y}) · ${placement.rotation}°`;
    item.append(button); list.append(item);
  }
  placementDetails.append(placementSummaryElement, list); panel.append(placementDetails, renderRoomFindings(variant)); return panel;
}

function roomCellsText(cells) {
  return cells.map(({ x, y }) => `${x},${y}`).join('\n');
}

function renderRoomShapeControls(variant) {
  const draft = roomShapeDraft(variant); const section = document.createElement('section'); section.className = 'room-shape-controls room-panel';
  section.append(sectionHeading('Cell classes', 'Every cell has exactly one visible class: room floor, outside room, or blocked in room. Blocked cells belong to the room for coverage, but cannot be crossed or hold props.'));
  const summary = document.createElement('p'); summary.className = 'room-shape-summary';
  const total = variant.width * variant.height; const floorCount = total - draft.voidCells.length - draft.blockedCells.length;
  summary.textContent = `${total} total · ${floorCount} room floor · ${draft.voidCells.length} outside · ${draft.blockedCells.length} blocked`;
  const legend = document.createElement('div'); legend.className = 'room-cell-legend';
  for (const [kind, label] of [['ROOM', 'Room floor'], ['VOID', 'Outside room'], ['BLOCKED', 'Blocked in room']]) {
    const item = document.createElement('span'); const swatch = document.createElement('i'); swatch.dataset.cellKind = kind; swatch.setAttribute('aria-hidden', 'true'); item.append(swatch, label); legend.append(item);
  }
  let conflict = null;
  if (state.roomUi.shapeConflict) { conflict = document.createElement('p'); conflict.className = 'asset-conflict'; conflict.setAttribute('role', 'alert'); conflict.textContent = state.roomUi.shapeConflict; }
  const coordinates = document.createElement('details'); coordinates.className = 'room-shape-coordinate-editor';
  const coordinateSummary = document.createElement('summary'); coordinateSummary.textContent = 'Structured coordinate editor';
  const form = document.createElement('form'); form.dataset.roomForm = 'shape-coordinates'; form.className = 'room-form';
  const voidInput = document.createElement('textarea'); voidInput.name = 'voidCells'; voidInput.rows = 5; voidInput.value = roomCellsText(draft.voidCells); voidInput.placeholder = 'One x,y coordinate per line';
  const blockedInput = document.createElement('textarea'); blockedInput.name = 'blockedCells'; blockedInput.rows = 5; blockedInput.value = roomCellsText(draft.blockedCells); blockedInput.placeholder = 'One x,y coordinate per line';
  const apply = document.createElement('button'); apply.type = 'submit'; apply.textContent = 'Apply coordinates to draft';
  form.append(roomField('Outside-room coordinates', voidInput), roomField('Blocked in-room coordinates', blockedInput), apply); coordinates.append(coordinateSummary, form);
  section.append(summary, legend); if (conflict) section.append(conflict); section.append(coordinates); return section;
}

function renderRoomEditorDock(variant, snapshot, library) {
  variant = roomMoveTools.project(variant);
  const dock = document.createElement('aside'); dock.className = 'room-editor-dock'; dock.dataset.roomScroll = 'dock'; dock.append(renderRoomDockNavigation(), renderRoomLayers());
  if (state.roomUi.dockPanel === 'properties') {
    dock.append(renderRoomEditForms(variant, 'purpose'));
  } else if (state.roomUi.dockPanel === 'check') {
    dock.append(renderRoomLifecycle(variant), renderRoomFindings(variant));
  } else if (state.roomUi.activeTool.startsWith('PAINT_')) {
    dock.append(renderRoomShapeControls(variant), renderRoomEditForms(variant, 'shape'));
  } else if (state.roomUi.activeTool === 'ENTRANCE') {
    dock.append(renderRoomEditForms(variant, 'entrances'), renderRoomInspector(variant, snapshot));
  } else if (state.roomUi.activeTool === 'SURFACE') {
    dock.append(roomSurfaceTools.render());
  } else if (state.roomUi.activeTool === 'PROP') {
    dock.append(renderRoomPalette(variant, snapshot, { kinds: ['prop', 'item'] }), renderRoomPlacementPreview(variant, snapshot), renderRoomInspector(variant, snapshot), renderRoomProposalReview(variant, library.proposals));
  } else dock.append(renderRoomInspector(variant, snapshot));
  return dock;
}

function applyRoomShapeDraftLock(root, variant) {
  if (!roomMoveTools.hasPending()) return;
  for (const action of ['proposal-decide', 'proposal-apply', 'validate', 'finalize', 'fork', 'warning-save']) {
    for (const control of root.querySelectorAll(`[data-room-control="${action}"]`)) { control.disabled = true; control.title = 'Save or discard all Room changes first.'; }
  }
}

function renderRoomEditForms(variant, mode = 'all') {
  const section = document.createElement('section'); section.className = 'room-authoring';
  const resize = document.createElement('form'); resize.dataset.roomForm = 'resize'; resize.className = 'room-form compact';
  const rw = document.createElement('input'); rw.type = 'number'; rw.name = 'width'; rw.min = '3'; rw.max = '64'; rw.value = String(variant.width);
  const rh = document.createElement('input'); rh.type = 'number'; rh.name = 'height'; rh.min = '3'; rh.max = '64'; rh.value = String(variant.height);
  const resizeSubmit = document.createElement('button'); resizeSubmit.type = 'submit'; resizeSubmit.textContent = 'Resize';
  resize.append(roomField('Width', rw), roomField('Height', rh), resizeSubmit);
  const resizeNote = document.createElement('p'); resizeNote.className = 'room-resize-guidance';
  resizeNote.textContent = 'Resize the local Room draft. Content that would be clipped requires confirmation; Save changes keeps all edits together.';
  const connector = document.createElement('form'); connector.dataset.roomForm = 'connector'; connector.className = 'room-form compact';
  const side = document.createElement('select'); side.name = 'side'; for (const value of ['north', 'east', 'south', 'west']) { const option = document.createElement('option'); option.value = value; option.textContent = value; side.append(option); }
  const offset = document.createElement('input'); offset.type = 'number'; offset.name = 'offset'; offset.min = '0'; offset.value = '1';
  const aperture = document.createElement('input'); aperture.type = 'number'; aperture.name = 'width'; aperture.min = '1'; aperture.value = '1';
  const clearance = document.createElement('input'); clearance.type = 'number'; clearance.name = 'clearanceInside'; clearance.min = '0'; clearance.max = '16'; clearance.value = '1';
  const add = document.createElement('button'); add.type = 'submit'; add.textContent = 'Add connector';
  connector.append(roomField('Edge', side), roomField('Offset', offset), roomField('Aperture', aperture), roomField('Inside clearance', clearance), add);
  const intent = document.createElement('form'); intent.dataset.roomForm = 'intent'; intent.className = 'room-form intent';
  for (const layer of ['game_design', 'level_design', 'room_design']) {
    const existing = variant.intentTrace.find((entry) => entry.layer === layer);
    const input = document.createElement('input'); input.name = layer; input.required = true; input.maxLength = 256; input.value = existing?.summary ?? ''; input.placeholder = `${layer.replace('_', ' ')} rule`;
    intent.append(roomField(layer.replace('_', ' '), input));
  }
  const saveIntent = document.createElement('button'); saveIntent.type = 'submit'; saveIntent.textContent = 'Apply intent to draft'; intent.append(saveIntent);
  for (const control of [...resize.elements, ...connector.elements, ...intent.elements]) control.disabled = variant.lifecycle !== 'DRAFT';
  const copy = {
    shape: ['Room size', 'Resize the bounded working area only after the saved shape and placed content fit inside it.'],
    entrances: ['Entrances', 'Add an opening on the outside edge and keep its complete inside approach on ordinary room cells.'],
    purpose: ['Room size and intent', 'Resize the saved bounded area and record the design purpose in plain language.'],
  }[mode] ?? ['Authoring controls', 'Resize explicitly, author edge apertures and clearance, and retain the three-layer intent trace.'];
  section.append(sectionHeading(...copy));
  if (mode === 'shape') section.append(resizeNote, resize);
  else if (mode === 'entrances') section.append(connector);
  else if (mode === 'purpose') section.append(resizeNote, resize, intent);
  else section.append(resizeNote, resize, connector, intent);
  return section;
}

function roomProposalDraft(proposal, item) {
  state.roomUi.decisionDrafts[proposal.proposalId] ??= {};
  state.roomUi.decisionDrafts[proposal.proposalId][item.itemId] ??= { disposition: 'ACCEPTED', reason: '' };
  return state.roomUi.decisionDrafts[proposal.proposalId][item.itemId];
}

function roomProposalDiffSummary(item) {
  const before = item.diff?.before ?? null;
  const after = item.diff?.after ?? null;
  const pin = (placement) => `${placement.assetId}@${placement.assetVersion}:${placement.metadataVersion}`;
  const coordinate = (placement) => `(${placement.anchor.x},${placement.anchor.y}) · ${placement.rotation}°`;
  if (item.operation === 'add' && after) return `Add ${after.placementId} · ${pin(after)} → ${coordinate(after)} · ${after.layer}`;
  if (item.operation === 'remove' && before) return `Remove ${before.placementId} · ${pin(before)} from ${coordinate(before)} · ${before.layer}`;
  if (item.operation === 'move' && before && after) return `Move ${before.placementId} · ${pin(before)} · ${coordinate(before)} → ${coordinate(after)} · ${after.layer}`;
  return `Invalid ${item.operation} diff`;
}

function resolveRoomProposalSelection(variant, proposals) {
  const relevant = proposals.filter(({ roomVariantId }) => roomVariantId === variant.roomVariantId);
  if (relevant.length && !relevant.some(({ proposalId }) => proposalId === state.roomUi.selectedProposalId)) {
    state.roomUi.selectedProposalId = relevant.find(({ state: proposalState }) => proposalState === 'PENDING')?.proposalId ?? relevant.at(-1).proposalId;
  }
  return relevant;
}

function renderRoomProposalReview(variant, proposals) {
  const relevant = resolveRoomProposalSelection(variant, proposals);
  const section = document.createElement('section'); section.className = 'proposal-review room-proposal-review';
  section.append(sectionHeading('Placement proposal review', 'Agents may submit bounded placement diffs. Only the owner can decide every item and atomically apply the accepted subset.'));
  if (!relevant.length) { section.append(emptyState('No room proposals', 'The canvas remains owner-authored; scoped agent suggestions appear here as complete diffs.')); return section; }
  const selector = document.createElement('select'); selector.dataset.roomProposalSelect = 'true'; selector.dataset.roomControl = 'proposal-select';
  for (const proposal of relevant) { const option = document.createElement('option'); option.value = proposal.proposalId; option.textContent = `${proposal.proposalId} · ${proposal.state} · v${proposal.proposalVersion}`; selector.append(option); }
  selector.value = state.roomUi.selectedProposalId; section.append(selector);
  const proposal = relevant.find(({ proposalId }) => proposalId === state.roomUi.selectedProposalId); if (!proposal) return section;
  section.dataset.roomProposal = proposal.proposalId; section.dataset.proposalState = proposal.state;
  if (!state.roomUi.dirty) state.roomUi.decisionContext = { proposalId: proposal.proposalId, proposalVersion: proposal.proposalVersion };
  if (state.roomUi.conflict?.proposalId === proposal.proposalId) {
    const conflict = document.createElement('div'); conflict.className = 'asset-conflict'; conflict.textContent = state.roomUi.conflict.message; section.append(conflict);
  }
  const header = document.createElement('div'); header.className = 'proposal-header';
  const copy = document.createElement('div'); const heading = document.createElement('h3'); heading.textContent = proposal.proposalId;
  const detail = document.createElement('p'); detail.textContent = `Targets room v${proposal.expectedRoomVariantVersion} · ${proposal.items.length} item(s) · ${findingSummary(proposal.findings)}`;
  copy.append(heading, detail); header.append(copy, roomStatusPill(proposal.state)); section.append(header);
  const proposalFindings = document.createElement('details'); proposalFindings.className = 'room-proposal-findings';
  const proposalFindingsSummary = document.createElement('summary'); proposalFindingsSummary.textContent = `Complete proposed-state findings (${proposal.findings.length})`;
  proposalFindings.append(proposalFindingsSummary, findingsList(proposal.findings)); section.append(proposalFindings);
  const items = document.createElement('div'); items.className = 'proposal-items'; items.dataset.roomScroll = 'proposals';
  for (const proposalItem of proposal.items) {
    const article = document.createElement('article'); article.className = 'proposal-item room-proposal-item';
    article.dataset.roomProposalItem = proposalItem.itemId;
    const itemHeading = document.createElement('div'); itemHeading.className = 'proposal-item-heading';
    const title = document.createElement('h4'); title.textContent = `${proposalItem.itemId} · ${proposalItem.operation}`; itemHeading.append(title); article.append(itemHeading);
    const diff = document.createElement('p'); diff.className = 'room-proposal-diff'; diff.textContent = roomProposalDiffSummary(proposalItem);
    const targetIds = new Set([proposalItem.diff?.before?.placementId, proposalItem.diff?.after?.placementId].filter(Boolean));
    const relatedFindings = proposal.findings.filter(({ targetId }) => targetIds.has(targetId));
    article.append(diff, findingsList(relatedFindings));
    if (proposal.state === 'PENDING') {
      const draft = roomProposalDraft(proposal, proposalItem); const fields = document.createElement('div'); fields.className = 'proposal-decision-fields';
      const disposition = document.createElement('select'); disposition.dataset.roomProposalDisposition = proposalItem.itemId; disposition.dataset.proposalId = proposal.proposalId; disposition.dataset.roomControl = 'proposal-disposition';
      for (const value of ['ACCEPTED', 'REJECTED']) { const option = document.createElement('option'); option.value = value; option.textContent = value; disposition.append(option); } disposition.value = draft.disposition;
      const reason = document.createElement('textarea'); reason.dataset.roomProposalReason = proposalItem.itemId; reason.dataset.proposalId = proposal.proposalId; reason.placeholder = 'Required rejection reason'; reason.value = draft.reason; reason.disabled = draft.disposition === 'ACCEPTED'; reason.dataset.roomControl = 'proposal-reason';
      fields.append(disposition, reason); article.append(fields);
    } else {
      const decision = document.createElement('p'); decision.className = 'proposal-decision-record'; decision.textContent = `${proposalItem.decision?.disposition ?? 'UNKNOWN'}${proposalItem.decision?.reason ? ` · ${proposalItem.decision.reason}` : ''}`; article.append(decision);
    }
    items.append(article);
  }
  section.append(items); const actions = document.createElement('div'); actions.className = 'proposal-actions';
  if (proposal.state === 'PENDING') {
    const decide = roomControl('Record complete decision', 'proposal-decide', { proposalId: proposal.proposalId });
    decide.disabled = state.roomUi.conflict?.proposalId === proposal.proposalId; actions.append(decide);
  }
  if (proposal.state === 'DECIDED') actions.append(roomControl('Apply accepted subset', 'proposal-apply', { proposalId: proposal.proposalId }));
  section.append(actions); return section;
}

function renderRoomLifecycle(variant) {
  const section = document.createElement('section'); section.className = 'room-lifecycle';
  const warnings = variant.findings.filter(({ severity }) => severity === 'WARNING');
  const heading = document.createElement('div'); heading.className = 'room-lifecycle-heading';
  const title = document.createElement('div'); const h3 = document.createElement('h3'); h3.textContent = 'Lifecycle gate';
  const copy = document.createElement('p'); copy.textContent = 'Validation blocks on errors. Finalization also requires explicit disposition of every current warning.';
  title.append(h3, copy); heading.append(title, roomStatusPill(variant.lifecycle)); section.append(heading);
  if (warnings.length && variant.lifecycle !== 'FINAL') {
    const fieldset = document.createElement('fieldset'); fieldset.className = 'warning-dispositions';
    const legend = document.createElement('legend'); legend.textContent = 'Accepted current warnings'; fieldset.append(legend);
    for (const warning of warnings) {
      const input = document.createElement('input'); input.type = 'checkbox'; input.dataset.roomWarning = warning.findingId; input.dataset.roomControl = 'warning'; input.checked = variant.acceptedWarningFindingIds.includes(warning.findingId);
      fieldset.append(roomField(`${warning.ruleId} · ${warning.explanation}`, input));
    }
    fieldset.append(roomControl('Save warning decisions', 'warning-save')); section.append(fieldset);
  }
  const actions = document.createElement('div'); actions.className = 'room-lifecycle-actions';
  if (variant.lifecycle === 'DRAFT') actions.append(roomControl('Validate immutable version', 'validate'));
  if (variant.lifecycle === 'VALIDATED') actions.append(roomControl('Finalize immutable version', 'finalize'));
  if (variant.lifecycle === 'FINAL') actions.append(roomControl('Fork new DRAFT version', 'fork'));
  section.append(actions); return section;
}

function renderRoomErrorAttention(entry) {
  const projection = roomHeadFindingProjection(entry);
  if (projection.state === 'AVAILABLE' && projection.errors.length === 0) return null;
  const section = document.createElement('section'); section.className = 'room-error-attention'; section.setAttribute('role', 'alert');
  section.dataset.roomErrorState = projection.state === 'AVAILABLE' ? 'ERROR' : 'UNAVAILABLE';
  const copy = document.createElement('div'); const title = document.createElement('strong'); const detail = document.createElement('p');
  if (projection.state === 'AVAILABLE') {
    title.textContent = `${projection.errors.length} saved error${projection.errors.length === 1 ? '' : 's'} need correction`;
    detail.textContent = `These findings are persisted with exact room v${projection.head.version}; validation remains blocked until a new saved version resolves them.`;
  } else {
    title.textContent = 'Saved room status unavailable — needs attention';
    detail.textContent = 'The exact referenced room head or its findings are unavailable. Studio will not present this room as clear.';
  }
  copy.append(title, detail);
  section.append(copy);
  if (projection.state === 'AVAILABLE') {
    const open = roomControl('Show saved findings', 'show-findings'); open.classList.add('secondary'); section.append(open);
  }
  return section;
}

const ROOM_PREVIEW_SVG_NS = 'http://www.w3.org/2000/svg';

function roomPreviewBinding(variant) {
  return createRoomPreviewBinding({
    projectId: state.project.projectId,
    projectRevision: state.project.revision,
    roomVariantId: variant.roomVariantId,
    roomVersion: variant.version,
  });
}

function roomPreviewBindingCoordinates(binding) {
  return {
    projectId: binding.projectId,
    projectRevision: binding.projectRevision,
    roomVariantId: binding.roomVariantId,
    roomVersion: binding.roomVersion,
  };
}

function cancelRoomPreviewLoad({ close = true } = {}) {
  state.roomUi.previewAbortController?.abort();
  state.roomUi.previewAbortController = null;
  if (close) state.roomUi.preview = transitionRoomPreviewUiState(state.roomUi.preview, { type: 'CLOSE' });
}

function captureRoomPreviewDomState(activeElement = document.activeElement) {
  const root = activeElement?.closest?.('[data-room-preview]');
  if (!root) return null;
  const inspect = activeElement.closest('[data-preview-inspect]');
  const focus = inspect
    ? { kind: 'inspect', entityId: inspect.dataset.previewInspect }
    : activeElement.closest('[data-preview-retry]')
      ? { kind: 'retry' }
      : { kind: 'root' };
  const scroll = {};
  for (const element of root.querySelectorAll('[data-room-scroll]')) {
    scroll[element.dataset.roomScroll] = { left: element.scrollLeft, top: element.scrollTop };
  }
  return { focus, scroll, page: { x: window.scrollX, y: window.scrollY } };
}

function restoreRoomPreviewDomState(saved) {
  if (!saved) return;
  requestAnimationFrame(() => {
    const root = elements['workspace-content'].querySelector('[data-room-preview]');
    if (!root) return;
    for (const element of root.querySelectorAll('[data-room-scroll]')) {
      const position = saved.scroll[element.dataset.roomScroll]; if (!position) continue;
      element.scrollLeft = Math.max(0, Math.min(position.left, element.scrollWidth - element.clientWidth));
      element.scrollTop = Math.max(0, Math.min(position.top, element.scrollHeight - element.clientHeight));
    }
    const target = saved.focus.kind === 'inspect'
      ? root.querySelector(`[data-preview-inspect="${CSS.escape(saved.focus.entityId)}"]`)
      : saved.focus.kind === 'retry'
        ? root.querySelector('[data-preview-retry]')
        : root;
    (target ?? root).focus({ preventScroll: true });
    window.scrollTo(saved.page.x, saved.page.y);
  });
}

async function loadRoomPreviewScene(binding, requestId, abortController) {
  try {
    const scene = await api(binding.path, { signal: abortController.signal });
    if (abortController.signal.aborted) return;
    state.roomUi.preview = transitionRoomPreviewUiState(state.roomUi.preview, {
      type: 'SCENE_READY', bindingKey: binding.key, requestId, scene,
    });
  } catch (error) {
    if (abortController.signal.aborted || error?.name === 'AbortError') return;
    state.roomUi.preview = transitionRoomPreviewUiState(state.roomUi.preview, {
      type: 'LOAD_FAILED', bindingKey: binding.key, requestId,
      code: error?.code === 'REVISION_CONFLICT' || error?.code === 'ROOM_VERSION_CONFLICT'
        ? 'PREVIEW_BINDING_MISMATCH' : 'PREVIEW_UNAVAILABLE',
    });
  } finally {
    if (state.roomUi.previewAbortController === abortController) state.roomUi.previewAbortController = null;
  }
  if (state.workspace === 'rooms' && state.roomUi.view === 'preview') {
    const domState = captureRoomPreviewDomState();
    renderWorkspace(); restoreRoomPreviewDomState(domState);
  }
}

function beginRoomPreviewLoad(binding, { retry = false } = {}) {
  cancelRoomPreviewLoad({ close: false });
  const requestId = state.roomUi.previewRequestId + 1;
  state.roomUi.previewRequestId = requestId;
  state.roomUi.preview = transitionRoomPreviewUiState(state.roomUi.preview, retry
    ? { type: 'RETRY', requestId }
    : {
        type: 'OPEN',
        binding: roomPreviewBindingCoordinates(binding),
        requestId,
      });
  const abortController = new AbortController();
  state.roomUi.previewAbortController = abortController;
  queueMicrotask(() => loadRoomPreviewScene(binding, requestId, abortController));
}

function ensureRoomPreviewLoad(binding) {
  if (state.roomUi.preview.bindingKey === binding.key && state.roomUi.preview.status !== 'CLOSED') return;
  beginRoomPreviewLoad(binding);
}

function roomPreviewSvgElement(name, attributes = {}) {
  const element = document.createElementNS(ROOM_PREVIEW_SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

function roomPreviewImageMatrix(segment, rotation) {
  const destination = segment.visualExtent;
  const pixels = segment.artifact.pixelSize;
  const source = {
    x: segment.sourceRect.x * pixels.width,
    y: segment.sourceRect.y * pixels.height,
    width: segment.sourceRect.width * pixels.width,
    height: segment.sourceRect.height * pixels.height,
  };
  if (rotation === 0) {
    const sx = destination.width / source.width; const sy = destination.height / source.height;
    return [sx, 0, 0, sy, destination.x - sx * source.x, destination.y - sy * source.y];
  }
  if (rotation === 90) {
    const sx = destination.height / source.width; const sy = destination.width / source.height;
    return [0, sx, -sy, 0, destination.x + destination.width + sy * source.y, destination.y - sx * source.x];
  }
  if (rotation === 180) {
    const sx = destination.width / source.width; const sy = destination.height / source.height;
    return [-sx, 0, 0, -sy, destination.x + destination.width + sx * source.x, destination.y + destination.height + sy * source.y];
  }
  const sx = destination.height / source.width; const sy = destination.width / source.height;
  return [0, -sx, sy, 0, destination.x - sy * source.y, destination.y + destination.height + sx * source.x];
}

function markRoomPreviewResourceFailed({ digest, bindingKey, requestId, rootOwner }) {
  const preview = state.roomUi.preview;
  if (!['READY', 'DEGRADED'].includes(preview.status)) return;
  const rootElement = elements['workspace-content'].querySelector('[data-room-preview]');
  if (rootElement !== rootOwner) return;
  const transitioned = transitionRoomPreviewUiState(preview, {
    type: 'RESOURCE_FAILED', bindingKey, requestId, digest,
  });
  if (transitioned === preview) return;
  state.roomUi.preview = transitioned;
  rootElement.dataset.roomPreviewState = state.roomUi.preview.status;
  rootElement.querySelector('[data-room-playtest]')?.remove();
  const status = rootElement.querySelector('[data-preview-load-status]');
  if (status) status.textContent = 'Some exact PNGs could not be loaded. Deterministic labeled placeholders are shown; no newer asset was substituted.';
  for (const resource of rootElement.querySelectorAll(`[data-preview-digest="${digest}"]`)) resource.setAttribute('visibility', 'hidden');
  for (const fallback of rootElement.querySelectorAll(`[data-preview-fallback-digest="${digest}"]`)) fallback.removeAttribute('visibility');
}

function renderRoomPreviewSvg(scene, binding, requestId, rootOwner) {
  assertRoomPreviewSceneBinding(scene, roomPreviewBindingCoordinates(binding));
  const drawOrder = roomPreviewTopDownDrawOrder(scene);
  const mapping = mapRoomPreviewViewport(scene, { width: 960, height: 620, padding: .5 });
  const svg = roomPreviewSvgElement('svg', {
    viewBox: `${mapping.viewBox.x} ${mapping.viewBox.y} ${mapping.viewBox.width} ${mapping.viewBox.height}`,
    preserveAspectRatio: 'xMidYMid meet', role: 'img',
    'aria-label': `Top-down approximate Studio preview of ${scene.room.displayName}`,
  });
  svg.dataset.previewScene = '';
  const background = roomPreviewSvgElement('rect', {
    x: scene.room.bounds.x, y: scene.room.bounds.y,
    width: scene.room.bounds.width, height: scene.room.bounds.height,
    class: 'room-preview-room-bounds',
  });
  svg.append(background);
  const voidCells = new Set(scene.room.voidCells.map(({ x, y }) => `${x},${y}`));
  const blockedCells = new Set(scene.room.blockedCells.map(({ x, y }) => `${x},${y}`));
  for (let y = 0; y < scene.room.bounds.height; y += 1) {
    for (let x = 0; x < scene.room.bounds.width; x += 1) {
      const key = `${x},${y}`; const kind = voidCells.has(key) ? 'VOID' : blockedCells.has(key) ? 'BLOCKED' : 'ROOM';
      const cell = roomPreviewSvgElement('rect', { x, y, width: 1, height: 1, class: `room-preview-cell ${kind.toLowerCase()}` });
      cell.dataset.previewCellKind = kind; cell.dataset.x = String(x); cell.dataset.y = String(y); svg.append(cell);
    }
  }
  const defs = roomPreviewSvgElement('defs'); svg.append(defs);
  const entityById = new Map(scene.entities.map((entity) => [entity.entityId, entity]));
  let drawIndex = 0;
  for (const order of drawOrder) {
    const entity = entityById.get(order.entityId);
    const segment = entity?.segments.find(({ segmentId }) => segmentId === order.segmentId);
    if (!entity || !segment) continue;
    const resource = validateRoomPreviewResource(segment.artifact, binding.projectId);
    const clipId = `room-preview-clip-${drawIndex}`;
    const clipPath = roomPreviewSvgElement('clipPath', { id: clipId });
    clipPath.append(roomPreviewSvgElement('rect', {
      x: segment.visualExtent.x, y: segment.visualExtent.y,
      width: segment.visualExtent.width, height: segment.visualExtent.height,
    }));
    defs.append(clipPath);
    const group = roomPreviewSvgElement('g', { 'clip-path': `url(#${clipId})` });
    group.dataset.previewPlacementId = entity.entityId;
    group.dataset.previewSegmentKind = segment.phase;
    group.dataset.previewDrawIndex = String(drawIndex);
    const fallback = roomPreviewSvgElement('g', { visibility: 'hidden' }); fallback.dataset.previewFallbackDigest = resource.digest;
    fallback.append(roomPreviewSvgElement('rect', {
      x: segment.visualExtent.x, y: segment.visualExtent.y,
      width: segment.visualExtent.width, height: segment.visualExtent.height,
      class: 'room-preview-resource-fallback',
    }));
    const fallbackLabel = roomPreviewSvgElement('text', {
      x: segment.visualExtent.x + .08, y: segment.visualExtent.y + .3,
      class: 'room-preview-resource-fallback-label',
    });
    fallbackLabel.textContent = 'exact PNG unavailable'; fallback.append(fallbackLabel);
    const image = roomPreviewSvgElement('image', {
      x: 0, y: 0,
      width: resource.pixelSize.width, height: resource.pixelSize.height,
      transform: `matrix(${roomPreviewImageMatrix(segment, entity.source.rotation).join(' ')})`,
      'aria-hidden': 'true',
    });
    image.dataset.previewDigest = resource.digest;
    image.dataset.previewResourceState = 'LOADING';
    image.addEventListener('load', () => { image.dataset.previewResourceState = 'READY'; }, { once: true });
    image.addEventListener('error', () => {
      image.dataset.previewResourceState = 'FAILED';
      markRoomPreviewResourceFailed({ digest: resource.digest, bindingKey: binding.key, requestId, rootOwner });
    }, { once: true });
    image.setAttribute('href', resource.resourcePath);
    group.append(fallback, image); svg.append(group); drawIndex += 1;
  }
  const selected = entityById.get(state.roomUi.previewSelectedEntityId);
  if (selected) {
    const footprint = roomPreviewSvgElement('rect', {
      x: selected.logicalFootprint.x, y: selected.logicalFootprint.y,
      width: selected.logicalFootprint.width, height: selected.logicalFootprint.height,
      class: 'room-preview-logical-footprint',
    });
    footprint.dataset.previewLogicalFootprint = selected.entityId; svg.append(footprint);
    const visual = roomPreviewSvgElement('rect', {
      x: selected.visual.extent.x, y: selected.visual.extent.y,
      width: selected.visual.extent.width, height: selected.visual.extent.height,
      class: 'room-preview-visual-bounds',
    });
    visual.dataset.previewVisualBounds = selected.entityId; svg.append(visual);
    const anchor = roomPreviewSvgElement('circle', {
      cx: selected.groundAnchor.x, cy: selected.groundAnchor.y, r: .12,
      class: 'room-preview-ground-anchor',
    });
    anchor.dataset.previewGroundAnchor = selected.entityId; svg.append(anchor);
  }
  for (const connector of scene.room.connectors) {
    const thickness = .12; const horizontal = connector.side === 'north' || connector.side === 'south';
    const x = connector.side === 'east' ? scene.room.bounds.width - thickness : connector.side === 'west' ? 0 : connector.offset;
    const y = connector.side === 'south' ? scene.room.bounds.height - thickness : connector.side === 'north' ? 0 : connector.offset;
    const marker = roomPreviewSvgElement('rect', {
      x, y, width: horizontal ? connector.width : thickness,
      height: horizontal ? thickness : connector.width, class: 'room-preview-connector',
    });
    marker.dataset.previewConnectorId = connector.connectorId; svg.append(marker);
  }
  return svg;
}

function renderRoomPreviewObjects(scene) {
  const aside = document.createElement('aside'); aside.className = 'room-preview-objects'; aside.dataset.previewObjectList = '';
  aside.dataset.roomScroll = 'studio-preview-objects';
  const heading = document.createElement('h3'); heading.textContent = 'Exact placed objects';
  const copy = document.createElement('p'); copy.textContent = 'Inspect presentation guides without changing editor selection or room state.';
  const list = document.createElement('ul');
  for (const entity of scene.entities) {
    const item = document.createElement('li'); const button = document.createElement('button'); button.type = 'button';
    button.className = 'secondary'; button.dataset.previewInspect = entity.entityId;
    button.dataset.selected = String(state.roomUi.previewSelectedEntityId === entity.entityId);
    button.setAttribute('aria-pressed', String(state.roomUi.previewSelectedEntityId === entity.entityId));
    const label = document.createElement('strong'); label.textContent = entity.entityId;
    const detail = document.createElement('span');
    detail.textContent = `${entity.source.assetId} · A${entity.source.assetVersion}/M${entity.source.metadataVersion} · ${entity.source.rotation}° · ${entity.source.layer}`;
    button.append(label, detail); item.append(button); list.append(item);
  }
  aside.append(heading, copy, list);
  const legend = document.createElement('dl'); legend.className = 'room-preview-legend';
  for (const [term, description] of [
    ['Footprint', 'logical occupancy only'], ['Anchor', 'ground contact and primary depth'],
    ['Visual bounds', 'may overhang unoccupied cells'], ['Segments', 'background / body / foreground with PNG alpha'],
  ]) {
    const dt = document.createElement('dt'); dt.textContent = term; const dd = document.createElement('dd'); dd.textContent = description; legend.append(dt, dd);
  }
  aside.append(legend);
  const findings = [...scene.room.findings, ...scene.findings];
  if (findings.length) {
    const findingsHeading = document.createElement('h3'); findingsHeading.textContent = 'Read-only findings';
    const findingsList = document.createElement('ul'); findingsList.className = 'room-preview-findings';
    for (const finding of findings) {
      const item = document.createElement('li'); const strong = document.createElement('strong'); strong.textContent = `${finding.severity} · ${finding.ruleId}`;
      const text = document.createElement('span'); text.textContent = finding.explanation; item.append(strong, text); findingsList.append(item);
    }
    aside.append(findingsHeading, findingsList);
  }
  return aside;
}

function renderRoomViewSwitch(variant) {
  const navigation = document.createElement('nav'); navigation.className = 'room-view-switch'; navigation.setAttribute('aria-label', 'Room view');
  for (const [view, label] of [['editor', 'Editor'], ['preview', 'Studio preview']]) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.roomView = view; button.textContent = label;
    button.setAttribute('aria-pressed', String(state.roomUi.view === view));
    button.disabled = view === 'preview' && (roomMoveTools.hasPending() || state.roomMutationPending || Boolean(state.roomUi.pendingPlacementAdd));
    if (view === 'preview') button.setAttribute('aria-describedby', 'room-preview-view-description');
    navigation.append(button);
  }
  const description = document.createElement('span'); description.id = 'room-preview-view-description'; description.className = 'room-view-description';
  description.textContent = roomMoveTools.hasPending()
    ? `Preview uses saved room v${variant.version}; unsaved shape changes are excluded.`
    : 'Preview reads the exact saved room version.';
  navigation.append(description); return navigation;
}

function roomPlaytestControls(variant, binding, preview) {
  const row = document.createElement('div');
  row.className = 'room-preview-actions';
  row.dataset.roomPlaytest = '';
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.downloadPlaytest = '';
  button.textContent = 'Download playtest';
  const note = document.createElement('span');
  note.className = 'room-view-description';
  note.setAttribute('role', 'status');
  row.append(button, note);

  function blocked() {
    if (state.uiMode !== 'local' || !state.agentAccessCsrf || state.workspace !== 'rooms'
        || state.roomUi.view !== 'preview' || state.roomUi.preview !== preview || preview.status !== 'READY'
        || state.roomUi.selectedRoomVariantId !== binding.roomVariantId || state.project?.projectId !== binding.projectId
        || state.project.revision !== binding.projectRevision) return 'Reopen the saved room preview.';
    if (roomMoveTools.hasPending() || roomMoveTools.isLocked() || state.roomMutationPending
        || roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isLocked()
        || state.roomUi.pendingPlacementAdd || state.roomUi.dirty || state.roomUi.shapeDraft?.dirty
        || state.roomUi.shapeConflict || state.roomUi.conflict) return 'Resolve pending room changes first.';
    if (variant.findings.some(f => f.severity === 'ERROR')) return 'Fix the saved room errors first.';
    if (!roomPinnedAssetsReady(variant)) return state.roomUi.pinnedAssets.status === 'loading'
      ? 'Waiting for exact saved assets.' : 'Retry loading the missing room assets first.';
    return '';
  }
  const reason = blocked();
  button.disabled = Boolean(reason);
  note.textContent = reason || 'Open the .sfroom file in the game to test movement. Includes the saved room image and blocking grid.';
  button.addEventListener('click', async event => {
    if (!event.isTrusted || button.disabled || blocked()) return;
    button.disabled = true;
    note.textContent = 'Preparing the saved room…';
    const signal = AbortSignal.timeout(30_000);
    try {
      const { playtestManifest, renderPlaytest } = await import('./room-playtest.js');
      if (!row.isConnected || blocked()) return;
      const manifest = playtestManifest(preview.scene, variant, exactRoomAsset);
      const file = await renderPlaytest(preview.scene, manifest, roomPreviewImageMatrix, signal);
      if (!row.isConnected || blocked()) return;
      // Check the server head again after the asynchronous image work. The
      // exact read rejects concurrent saves even before the next UI refresh.
      const current = await api(binding.path, { signal, cache: 'no-store', redirect: 'error' });
      assertRoomPreviewSceneBinding(current, roomPreviewBindingCoordinates(binding));
      if (current.source.roomContentFingerprint !== manifest.fingerprint) throw new Error();
      if (!row.isConnected || blocked()) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = `room-v${manifest.version}-${manifest.fingerprint.slice(0, 8)}.sfroom`;
      try {
        link.click();
        note.textContent = `Download started for room v${manifest.version}. Open the .sfroom file in the game.`;
      } finally {
        setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
      }
    } catch (error) {
      note.textContent = error.name === 'PlaytestError' ? error.message
        : 'Could not verify the saved room. Reopen Studio preview and try again.';
    } finally {
      const issue = blocked();
      button.disabled = Boolean(issue);
      if (issue) note.textContent = issue;
    }
  });
  return row;
}

function renderRoomStudioPreview(variant) {
  const binding = roomPreviewBinding(variant); ensureRoomPreviewLoad(binding);
  const preview = state.roomUi.preview;
  const section = document.createElement('section'); section.className = 'room-studio-preview'; section.dataset.roomPreview = '';
  section.tabIndex = -1;
  section.dataset.roomPreviewState = preview.status; section.dataset.projectId = binding.projectId;
  section.dataset.projectRevision = String(binding.projectRevision); section.dataset.roomVariantId = binding.roomVariantId;
  section.dataset.roomVersion = String(binding.roomVersion); section.setAttribute('aria-busy', String(preview.status === 'LOADING'));
  const header = document.createElement('header'); header.className = 'room-preview-header';
  const copy = document.createElement('div'); const heading = document.createElement('h2'); heading.textContent = 'Approximate Studio Preview · read-only';
  heading.dataset.previewReadOnlyNotice = '';
  const exact = document.createElement('p'); exact.className = 'room-preview-binding';
  exact.textContent = `Project ${binding.projectId} · revision r${binding.projectRevision} · Room ${binding.roomVariantId} · room version v${binding.roomVersion}`;
  const limits = document.createElement('p'); limits.className = 'room-preview-limits';
  limits.textContent = 'Position and layering only — not Numberdroid runtime output. This does not validate, accept, finalize, publish, or change the room. Lighting, animation, shaders, physics and runtime behavior may differ.';
  copy.append(heading, exact, limits); header.append(copy); section.append(header);
  const status = document.createElement('p'); status.className = 'room-preview-load-status'; status.dataset.previewLoadStatus = ''; status.setAttribute('aria-live', 'polite');
  if (preview.status === 'LOADING') {
    status.textContent = `Loading exact saved revision r${binding.projectRevision}, room v${binding.roomVersion}…`; section.append(status); return section;
  }
  if (preview.status === 'ERROR') {
    status.setAttribute('role', 'alert'); status.textContent = preview.error?.message ?? 'The exact Studio preview is unavailable.';
    const actions = document.createElement('div'); actions.className = 'room-preview-error-actions';
    const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'secondary'; retry.dataset.previewRetry = ''; retry.textContent = 'Retry exact preview';
    const back = document.createElement('button'); back.type = 'button'; back.dataset.roomView = 'editor'; back.textContent = 'Back to editor'; actions.append(retry, back);
    section.append(status, actions); return section;
  }
  const scene = preview.scene;
  status.textContent = preview.status === 'DEGRADED'
    ? 'Some exact PNGs are unavailable. Labeled placeholders are shown without fallback substitution.'
    : 'Exact portable scene loaded. Transparent PNG pixels preserve lower layers.';
  const layout = document.createElement('div'); layout.className = 'room-preview-layout';
  const stage = document.createElement('div'); stage.className = 'room-preview-stage'; stage.dataset.roomScroll = 'studio-preview';
  stage.append(renderRoomPreviewSvg(scene, binding, preview.requestId, section));
  layout.append(stage, renderRoomPreviewObjects(scene));
  section.append(status);
  if (state.uiMode === 'local' && state.agentAccessCsrf && preview.status === 'READY') {
    section.append(roomPlaytestControls(variant, binding, preview));
  }
  section.append(layout);
  return section;
}

function renderRooms(snapshot) {
  const fragment = document.createDocumentFragment(); const library = currentRoomLibrary(snapshot);
  if (state.roomNavigation.projectId !== state.project.projectId) state.roomNavigation = createRoomNavigationState(state.project.projectId);
  if (state.roomNavigation.route !== 'editor') return renderRoomNavigation(library);
  fragment.append(roomNavigationBack());
  if (!library.variants.length) { fragment.append(emptyState('Room unavailable', 'Return to Rooms to choose or create a room.')); return fragment; }
  if (!library.variants.some(({ roomVariantId }) => roomVariantId === state.roomUi.selectedRoomVariantId)) state.roomUi.selectedRoomVariantId = library.variants[0].roomVariantId;
  const selectedEntry = library.variants.find(({ roomVariantId }) => roomVariantId === state.roomUi.selectedRoomVariantId);
  const variant = exactRoomHead(selectedEntry);
  const header = document.createElement('section'); header.className = 'room-header';
  const selectorLabel = document.createElement('label'); const selectorCaption = document.createElement('span'); selectorCaption.textContent = 'Room / hallway';
  const selector = document.createElement('select'); selector.dataset.roomVariantSelect = 'true'; selector.dataset.roomControl = 'room-select';
  for (const entry of library.variants) {
    const head = exactRoomHead(entry); const projection = roomHeadFindingProjection(entry); const option = document.createElement('option'); option.value = entry.roomVariantId;
    if (!head) {
      option.textContent = `${entry.roomVariantId} · exact head unavailable`;
    } else {
      const entryArchetype = library.archetypes.find((candidate) => candidate.roomArchetypeId === head.roomArchetypeId && candidate.version === head.archetypeVersion);
      const attention = projection.errors.length ? ` · ${projection.errors.length} saved error${projection.errors.length === 1 ? '' : 's'}` : '';
      option.textContent = `${head.displayName} · ${entryArchetype?.kind ?? 'room'} · ${head.lifecycle} v${head.version}${attention}`;
    }
    selector.append(option);
  }
  selector.value = selectedEntry.roomVariantId; selectorLabel.append(selectorCaption, selector);
  const identity = document.createElement('div'); const heading = document.createElement('h2'); heading.textContent = variant?.displayName ?? selectedEntry.roomVariantId;
  heading.tabIndex = -1;
  const detail = document.createElement('p');
  const archetype = variant
    ? library.archetypes.find(({ roomArchetypeId, version }) => roomArchetypeId === variant.roomArchetypeId && version === variant.archetypeVersion)
    : null;
  detail.textContent = variant
    ? `${archetype?.displayName ?? 'Reusable room type'} · ${findingSummary(variant.findings)}`
    : 'The exact referenced room head is unavailable. No fallback version is opened as current.';
  const technical = document.createElement('details'); technical.className = 'room-header-technical';
  const technicalSummary = document.createElement('summary'); technicalSummary.textContent = 'Technical details';
  const technicalCopy = document.createElement('code'); technicalCopy.textContent = variant
    ? `${variant.roomVariantId} · archetype ${variant.roomArchetypeId}@${variant.archetypeVersion} · room version ${variant.version} · ${variant.lifecycle}`
    : `${selectedEntry.roomVariantId} · referenced head version ${selectedEntry.headVersion} · unavailable`;
  technical.append(technicalSummary, technicalCopy); identity.append(heading, detail, technical);
  const status = variant ? roomStatusPill(variant.lifecycle) : document.createElement('span');
  if (!variant) { status.className = 'status-pill'; status.dataset.roomLifecycle = 'UNAVAILABLE'; status.textContent = 'Head unavailable'; }
  header.append(selectorLabel, identity, status); fragment.append(header);
  const errorAttention = renderRoomErrorAttention(selectedEntry); if (errorAttention) fragment.append(errorAttention);
  if (!variant) {
    fragment.append(emptyState('Exact room head unavailable', 'Studio will not open a fallback room version as current. Restore the exact referenced head before editing or inspecting current findings.'));
    return fragment;
  }
  ensureRoomPinnedAssets(variant, snapshot);
  fragment.append(renderRoomPinnedAssetsStatus(variant, snapshot));
  fragment.append(renderRoomViewSwitch(variant));
  if (state.roomUi.view === 'preview') {
    fragment.append(renderRoomStudioPreview(variant));
    return fragment;
  }
  const editor = document.createElement('section'); editor.className = 'room-editor'; editor.append(renderRoomToolOptions(variant));
  const shell = document.createElement('div'); shell.className = 'room-editor-shell';
  shell.append(renderRoomToolbox(variant), renderRoomCanvas(variant, snapshot), renderRoomEditorDock(variant, snapshot, library));
  editor.append(shell); applyRoomShapeDraftLock(editor, variant); applyRoomPinnedAssetsLock(editor, variant, snapshot);
  fragment.append(editor);
  return fragment;
}

const TASK_STATE_LABELS = Object.freeze({
  ACTIVE: 'Agent work allowed',
  PAUSED: 'Waiting for you to continue',
  IN_REVIEW: 'Waiting for your review',
  CHANGES_REQUESTED: 'Waiting for you to restart the task',
  MERGED: 'Task completed',
  CANCELLED: 'Task ended',
  REJECTED: 'Task ended without changes',
  EXPIRED: 'Agent access expired',
  ANCESTOR_BLOCKED: 'Blocked by parent task',
  REVERTED: 'Changes undone',
});

const TASK_ACTION_LABELS = Object.freeze({
  pause: 'Pause agent work',
  resume: 'Let agent continue',
  cancel: 'Cancel task',
  reject: 'End task without adding changes',
  'submit-review': 'Review current result',
});

const TASK_EVENT_LABELS = Object.freeze({
  TASK_CREATED: 'Task created',
  BRANCH_COMMAND_ACCEPTED: 'Agent change saved',
  BRANCH_COMMAND_COMMITTED: 'Agent change saved',
  TASK_PAUSE: 'Agent work paused',
  TASK_RESUME: 'Agent continuation authorized',
  TASK_CANCEL: 'Task ended by its owner',
  TASK_REJECT: 'Task ended without adding changes',
  REVIEW_SUBMITTED: 'Result submitted for review',
  REVIEW_DECIDED: 'Review decisions saved',
  REVIEW_CHANGES_REQUESTED: 'Changes requested',
  TASK_MERGE: 'Accepted changes added to project',
  TASK_MERGED: 'Accepted changes added to project',
  TASK_REVERT: 'Task changes undone',
  MERGE_REVERTED: 'Task changes undone',
  CHILD_TASK_DERIVED: 'Restricted child task derived by Studio',
  TASK_DERIVED: 'Restricted child task derived by Studio',
});

const TASK_CAPABILITY_LABELS = Object.freeze({
  'project.read': 'Read the project',
  'source.write': 'Add or update sources',
  'room.archetype.create': 'Create a room template',
  'room.variant.create': 'Create an editable room',
  'room.variant.intent.set': 'Edit room intent',
  'room.variant.resize': 'Resize a room',
  'room.variant.connectors.set': 'Edit entrances and exits',
  'room.variant.placements.add': 'Add room contents',
  'room.variant.placements.move': 'Move room contents',
  'room.variant.placements.remove': 'Remove room contents',
  'room.variant.validate': 'Check a room, but never finalize it',
  'asset.processing-result.adopt': 'Save a processed image as a task-local DRAFT',
  'level.candidate.create': 'Create one immutable Level Candidate for read-only review',
  'task.child.derive': 'Let Studio derive one restricted Candidate child',
});

function taskStateLabel(stateValue) {
  return TASK_STATE_LABELS[stateValue] ?? stateValue.replaceAll('_', ' ').toLowerCase();
}

function taskWasReverted(entry) {
  return entry.timeline?.some(({ type }) => type === 'MERGE_REVERTED') ?? false;
}

function taskHasSavedChanges(entry) {
  return entry.timeline?.some(({ type }) => ['BRANCH_COMMAND_COMMITTED', 'BRANCH_COMMAND_ACCEPTED'].includes(type)) ?? false;
}

function taskEffectiveState(entry) {
  if (taskWasReverted(entry)) return 'REVERTED';
  if (entry.task.state === 'ACTIVE' && entry.task.authority?.executionAvailability === 'BLOCKED_BY_ANCESTOR') return 'ANCESTOR_BLOCKED';
  return entry.task.effectiveState ?? entry.task.state;
}

function taskEventActorLabel(entry, event) {
  if (event.actor?.displayName) return event.actor.displayName;
  const actorId = event.actor?.id ?? event.actorId;
  if (actorId === state.project?.snapshot.project.ownerId) return 'You';
  if (actorId === entry.task.agentId) return 'Assigned agent';
  return actorId ? 'Authorized collaborator' : 'Studio service';
}

function taskWorkflowPresentation(entry) {
  const stateValue = taskEffectiveState(entry);
  const levelCandidateReview = entry.review?.kind === 'studio.level-candidate-review';
  if (stateValue === 'IN_REVIEW' && entry.review?.state === 'OPEN' && entry.review.conflicts?.length) {
    return {
      state: stateValue,
      actor: 'You',
      next: 'End this task without adding its changes, then start a new task from the current project.',
      consequence: 'The proposed result stays out of the project, this task remains in history, and the assigned agent can no longer change it.',
    };
  }
  const presentations = {
    ACTIVE: { actor: 'Assigned agent', next: taskHasSavedChanges(entry) ? 'The agent can continue, or you can review the current result.' : 'The agent can work within the limits you chose.', consequence: 'Studio permits further work but does not start an agent. Changes stay separate until you review and accept them.' },
    ANCESTOR_BLOCKED: { actor: 'You', next: 'Inspect the parent task. This child cannot continue while its saved ancestor authority is blocked.', consequence: 'The child cannot execute, create a Candidate, or change the project.' },
    PAUSED: { actor: 'You', next: 'Choose whether the agent should continue or the task should end.', consequence: 'The assigned agent cannot make changes while this task is paused.' },
    CHANGES_REQUESTED: { actor: 'You', next: 'Let the agent continue when you are ready for the requested changes.', consequence: 'The assigned agent remains blocked until you restart the task.' },
    IN_REVIEW: { actor: 'You', next: 'Review every proposed change, then complete or end the task.', consequence: 'Nothing enters the project until you make and confirm the decision.' },
    MERGED: { actor: 'You, if needed', next: 'The work is complete. You may undo the added changes while keeping the history.', consequence: 'Accepted changes are in the project and the assigned agent can no longer change this task.' },
    REVERTED: { actor: 'No one', next: 'This task is complete and its project changes have been undone.', consequence: 'The task and review history remain available; no second undo is possible.' },
    CANCELLED: { actor: 'No one', next: 'Create a new task if more work is needed.', consequence: 'The assigned agent cannot make further changes for this task.' },
    REJECTED: { actor: 'No one', next: 'Create a new task from the current project if more work is needed.', consequence: 'No task changes were added and the assigned agent can no longer change this task.' },
    EXPIRED: { actor: 'You', next: 'End this task and create a new task if work should continue.', consequence: 'The expired agent access cannot be resumed or used.' },
  };
  if (levelCandidateReview && stateValue === 'IN_REVIEW') {
    return {
      state: stateValue,
      actor: 'You',
      next: 'Inspect the immutable Candidate evidence. This create path cannot decide or merge it.',
      consequence: 'The Candidate stays separate from the project. Review decision, merge, materialization, publication, and release require later explicit authority.',
    };
  }
  if (entry.task.authority?.origin === 'TRUSTED_SERVICE_CHILD' && stateValue === 'ACTIVE') {
    return {
      state: stateValue,
      actor: 'Assigned agent',
      next: 'The child may create exactly one immutable Candidate, then it must stop for your read-only inspection.',
      consequence: 'No review decision, acceptance, merge, Main write, materialization, repository write, publication, or release is authorized.',
    };
  }
  return { state: stateValue, ...(presentations[stateValue] ?? { actor: 'You', next: 'Inspect the task history.', consequence: 'No automatic action is taken.' }) };
}

function taskAttentionPresentation(entry) {
  const stateValue = taskEffectiveState(entry);
  if (stateValue === 'IN_REVIEW' && entry.review?.kind === 'studio.level-candidate-review') {
    return {
      kind: 'ACTION_REQUIRED',
      label: 'Waiting for your review',
      summary: 'Inspect the immutable Candidate evidence. This A4c create path provides no review-decision, merge, or materialization authority.',
    };
  }
  const conflicts = Array.isArray(entry.review?.conflicts) ? entry.review.conflicts : [];
  if (stateValue === 'IN_REVIEW' && entry.review?.state === 'OPEN' && conflicts.length) {
    const comparedRevision = Number.isInteger(entry.review?.comparedMainRevision)
      ? ` during the saved review comparison at project r${entry.review.comparedMainRevision}` : ' in the saved review';
    return {
      kind: 'CONFLICT',
      label: 'Recorded conflict — action required',
      summary: `${conflicts.length} overlapping project item${conflicts.length === 1 ? ' was' : 's were'} recorded${comparedRevision}. End this task without adding its changes, then create a new task from the current project. Main is always checked again before any merge.`,
    };
  }
  const presentations = {
    IN_REVIEW: { label: 'Waiting for your review', summary: 'Review every proposed change, then explicitly complete or end the task.' },
    ANCESTOR_BLOCKED: { label: 'Blocked by parent task', summary: 'Inspect the saved parent task. This child has no executable authority while its ancestor is blocked.' },
    PAUSED: { label: 'Action required', summary: 'Choose whether the assigned agent should continue or the task should end.' },
    CHANGES_REQUESTED: { label: 'Action required', summary: 'Restart the task when the assigned agent should address your requested changes.' },
    EXPIRED: { label: 'Action required', summary: 'End the expired task and create a new task if the work should continue.' },
  };
  const presentation = presentations[stateValue];
  return presentation ? { kind: 'ACTION_REQUIRED', ...presentation } : null;
}

function processingAttemptCopy(attempt, { secondary = false } = {}) {
  if (attempt.status === 'denied') {
    return secondary
      ? 'A later attempt was blocked by an existing safety or authority check. The saved DRAFT remains unchanged.'
      : 'An existing safety or authority check blocked that attempt. No DRAFT was created by that attempt.';
  }
  return secondary
    ? 'A later attempt could not complete safely. The saved DRAFT remains unchanged.'
    : 'The command did not complete safely. No processing DRAFT was created by that attempt.';
}

function processingGuidanceList(items, className, { correction = false } = {}) {
  const list = document.createElement('ul'); list.className = className;
  for (const item of items) {
    const row = document.createElement('li');
    if (correction) {
      const label = document.createElement('strong'); label.textContent = item.label; row.append(label);
    }
    const explanation = document.createElement('span'); explanation.textContent = item.explanation;
    const remediation = document.createElement('small'); remediation.textContent = item.remediation;
    row.append(explanation, remediation); list.append(row);
  }
  return list;
}

function processingPreviewFallback(stage, section) {
  stage.className = 'processed-asset-preview-stage asset-preview fallback';
  stage.dataset.previewState = 'UNAVAILABLE';
  stage.dataset.processingAdoptionPreviewState = 'UNAVAILABLE';
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', 'The exact image preview is unavailable.');
  section.dataset.processingPreviewState = 'UNAVAILABLE';
  const glyph = document.createElement('span'); glyph.className = 'preview-glyph'; glyph.setAttribute('aria-hidden', 'true'); glyph.textContent = '◇';
  const copy = document.createElement('span');
  const label = document.createElement('small'); label.textContent = 'Preview unavailable';
  const message = document.createElement('strong'); message.textContent = 'The exact image preview is unavailable.';
  copy.append(label, message); stage.replaceChildren(glyph, copy);
}

function renderProcessingPreview(adoption, section, projectId, taskId) {
  const figure = document.createElement('figure'); figure.className = 'processed-asset-preview';
  figure.dataset.processingAdoptionPreview = 'true';
  const stage = document.createElement('div'); stage.className = 'processed-asset-preview-stage asset-preview';
  const preview = adoption.asset.preview;
  const previewPath = processingAdoptionPreviewPath(adoption, projectId, taskId);
  if (preview.state === 'READY' && previewPath) {
    stage.classList.add('ready'); stage.dataset.previewState = 'READY'; stage.dataset.processingAdoptionPreviewState = 'READY';
    stage.removeAttribute('role'); stage.removeAttribute('aria-label');
    section.dataset.processingPreviewState = 'READY';
    const image = document.createElement('img'); image.src = previewPath; image.alt = preview.alt;
    image.dataset.processingAdoptionPreviewImage = 'true';
    image.width = preview.width; image.height = preview.height; image.decoding = 'async';
    image.addEventListener('error', () => processingPreviewFallback(stage, section), { once: true });
    stage.append(image);
  } else processingPreviewFallback(stage, section);
  const caption = document.createElement('figcaption');
  caption.textContent = `${adoption.asset.kind} · ${adoption.asset.pixelSize.width} × ${adoption.asset.pixelSize.height} pixels`;
  figure.append(stage, caption); return figure;
}

function renderProcessingAdoption(selected) {
  const section = document.createElement('section'); section.className = 'task-processing-adoption';
  section.dataset.taskAdoption = 'true';
  section.dataset.processingAdoption = 'true';
  section.dataset.processingAdoptionCandidate = 'not-user-accepted';
  section.dataset.taskSelectionKey = 'processing-adoption';
  const heading = document.createElement('div'); heading.className = 'task-processing-heading';
  const title = document.createElement('h3'); title.id = 'processed-asset-draft-heading'; title.textContent = 'Processed asset draft';
  const candidate = document.createElement('span'); candidate.className = 'candidate-label';
  candidate.textContent = 'implemented candidate — not user accepted';
  heading.append(title, candidate); section.append(heading); section.setAttribute('aria-labelledby', title.id);

  const projection = selectedTaskAdoptionProjection(state.project?.projectId, selected.task.taskId);
  const presentation = processingAdoptionPresentation({
    projection,
    activity: state.activity,
    projectId: state.project?.projectId,
    taskId: selected.task.taskId,
  });
  const adoptions = projection.availability === 'AVAILABLE' ? projection.adoptions : [];
  if (presentation.state === 'PROJECTION_UNAVAILABLE') {
    section.dataset.processingAdoptionState = 'PROJECTION_UNAVAILABLE';
    const stateHeading = document.createElement('h4'); stateHeading.textContent = 'Processed asset details are unavailable.';
    const copy = document.createElement('p'); copy.textContent = 'The task is still available; try loading it again.';
    section.append(stateHeading, copy); return section;
  }
  if (presentation.state !== 'WAITING_FOR_YOUR_REVIEW') {
    const { attempt } = presentation;
    section.dataset.processingAdoptionState = presentation.state;
    const stateHeading = document.createElement('h4');
    stateHeading.textContent = attempt?.status === 'denied'
      ? 'The agent was blocked before a draft could be saved.'
      : attempt?.status === 'failed'
        ? 'Preparing the draft failed.'
        : 'No processed asset draft has been saved yet.';
    section.append(stateHeading);
    if (attempt) {
      const copy = document.createElement('p'); copy.textContent = processingAttemptCopy(attempt); section.append(copy);
    } else if (taskEffectiveState(selected) === 'ACTIVE') {
      const copy = document.createElement('p');
      copy.textContent = 'The assigned agent may continue through the semantic commands already authorized for this task.';
      section.append(copy);
    }
    return section;
  }

  const { adoption } = presentation;
  section.dataset.processingAdoptionState = 'WAITING_FOR_YOUR_REVIEW';
  if (presentation.substates.includes('CORRECTION_REQUIRED')) section.dataset.correctionRequired = 'true';
  if (presentation.substates.includes('WARNINGS_UNRESOLVED')) section.dataset.warningsUnresolved = 'true';
  const stateHeading = document.createElement('h4'); stateHeading.textContent = 'Waiting for your review.';
  const consequence = document.createElement('p'); consequence.className = 'processed-asset-consequence';
  consequence.textContent = 'This exact image is saved in this task only. It is not part of Main or the project Asset Library.';
  section.append(stateHeading, consequence);
  const layout = document.createElement('div'); layout.className = 'processed-asset-layout';
  layout.append(renderProcessingPreview(adoption, section, state.project?.projectId, selected.task.taskId));
  const summary = document.createElement('div'); summary.className = 'processed-asset-summary';
  const name = document.createElement('h5'); name.textContent = adoption.asset.name;
  const facts = document.createElement('dl'); facts.className = 'policy-details';
  for (const [label, value] of [
    ['Kind', adoption.asset.kind],
    ['Dimensions', `${adoption.asset.pixelSize.width} × ${adoption.asset.pixelSize.height} pixels`],
    ['Saved as', adoption.operation === 'create' ? 'New task-local DRAFT' : 'Updated task-local DRAFT'],
    ['Quality', adoption.quality.correctionRequired ? 'Details still need correction' : 'No correction errors reported'],
  ]) {
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = value; facts.append(term, description);
  }
  summary.append(name, facts); layout.append(summary); section.append(layout);

  if (adoption.quality.correctionRequired) {
    const quality = document.createElement('section'); quality.className = 'processed-asset-quality correction-required';
    quality.dataset.processingAdoptionQuality = 'correction';
    const qualityHeading = document.createElement('h5'); qualityHeading.textContent = 'Details still need correction.';
    const qualityCopy = document.createElement('p'); qualityCopy.textContent = 'Keep the task open. This view does not add a metadata or correction command.';
    quality.append(qualityHeading, qualityCopy,
      processingGuidanceList(adoption.quality.correctionItems, 'processed-asset-guidance', { correction: true }));
    section.append(quality);
  }
  if (adoption.quality.unresolvedWarnings.length) {
    const warnings = document.createElement('section'); warnings.className = 'processed-asset-quality warnings-unresolved';
    warnings.dataset.processingAdoptionQuality = 'warnings';
    const warningHeading = document.createElement('h5'); warningHeading.textContent = 'Review these warnings.';
    const warningCopy = document.createElement('p'); warningCopy.textContent = 'These warnings remain unresolved; this view does not accept or dismiss them.';
    warnings.append(warningHeading, warningCopy,
      processingGuidanceList(adoption.quality.unresolvedWarnings, 'processed-asset-guidance'));
    section.append(warnings);
  }
  const { laterAttempt } = presentation;
  if (laterAttempt) {
    const notice = document.createElement('p'); notice.className = 'processed-asset-attempt-note';
    notice.textContent = processingAttemptCopy(laterAttempt, { secondary: true }); section.append(notice);
  }
  if (adoptions.length > 1) {
    const history = document.createElement('details'); history.className = 'task-technical-details processed-asset-history';
    history.dataset.taskDisclosureKey = 'processing-history';
    const historySummary = document.createElement('summary'); historySummary.textContent = `Earlier saved drafts (${adoptions.length - 1})`;
    historySummary.dataset.taskFocusKey = 'processing-history-summary';
    const list = document.createElement('ol');
    for (const earlier of adoptions.slice(0, -1).reverse()) {
      const item = document.createElement('li');
      item.textContent = `${earlier.asset.name} · ${earlier.operation} · ${earlier.asset.pixelSize.width} × ${earlier.asset.pixelSize.height} pixels · ${new Date(earlier.committedAt).toLocaleString()}`;
      list.append(item);
    }
    history.append(historySummary, list); section.append(history);
  }
  const technical = document.createElement('details'); technical.className = 'task-technical-details processed-asset-technical';
  technical.dataset.processingAdoptionTechnical = 'true';
  technical.dataset.taskDisclosureKey = 'processing-technical';
  const technicalSummary = document.createElement('summary'); technicalSummary.textContent = 'Technical details';
  technicalSummary.dataset.taskFocusKey = 'processing-technical-summary';
  const technicalFacts = document.createElement('dl'); technicalFacts.className = 'policy-details';
  for (const [label, value] of [
    ['Task branch revision', adoption.branchRevision], ['Committed', new Date(adoption.committedAt).toLocaleString()],
    ['Asset ID', adoption.asset.assetId], ['Asset / metadata version', `${adoption.asset.assetVersion} / ${adoption.asset.metadataVersion}`],
    ['Lifecycle', adoption.asset.lifecycle],
  ]) {
    const term = document.createElement('dt'); term.textContent = label;
    const description = document.createElement('dd'); description.textContent = value; technicalFacts.append(term, description);
  }
  technical.append(technicalSummary, technicalFacts); section.append(technical); return section;
}

function taskMergeBlockedReason(review) {
  if (!review || review.state !== 'OPEN') return 'This task is not ready to be completed.';
  if (review.conflicts?.length) return 'This result overlaps newer project work and cannot be added safely. End this task without adding changes, then create a new task from the current project.';
  if (review.items.some((item) => ['PENDING', 'CHANGES_REQUESTED'].includes(item.disposition))) {
    return 'Review every proposed change before completing this task.';
  }
  if (!review.items.some((item) => ['USER_ACCEPTED', 'AUTO_ACCEPTED_BY_POLICY'].includes(item.disposition))) {
    return 'Accept at least one proposed change before completing this task.';
  }
  return null;
}

function taskStateBadge(entry) {
  const presentation = taskWorkflowPresentation(entry);
  const badge = document.createElement('span'); badge.className = 'status-pill';
  const conflict = presentation.state === 'IN_REVIEW' && entry.review?.state === 'OPEN' && entry.review.conflicts?.length;
  badge.dataset.taskState = presentation.state;
  if (conflict) badge.dataset.taskAttention = 'CONFLICT';
  badge.textContent = conflict ? 'Changes cannot be added' : taskStateLabel(presentation.state);
  badge.setAttribute('aria-label', `Task status: ${badge.textContent}`);
  return badge;
}

function renderTaskComposer() {
  const section = document.createElement('section'); section.className = 'task-composer surface-card'; section.dataset.taskView = 'create';
  const heading = document.createElement('div'); heading.className = 'panel-heading';
  const title = document.createElement('div');
  const eyebrow = document.createElement('p'); eyebrow.className = 'eyebrow'; eyebrow.textContent = 'You stay in control';
  const name = document.createElement('h2'); name.textContent = 'Create a task for an agent';
  const back = document.createElement('button'); back.type = 'button'; back.className = 'studio-back-button secondary'; back.dataset.taskControl = 'back-to-list'; back.dataset.taskFocusKey = 'back-to-list'; back.textContent = 'Back to Agent tasks';
  title.append(eyebrow, name); heading.append(title); section.append(back, heading);
  const help = document.createElement('p'); help.className = 'task-help';
  help.textContent = 'Choose what the agent may change and for how long. Its work stays separate from the project until you review and accept it.';
  section.append(help);
  const form = document.createElement('form'); form.dataset.taskForm = 'create'; form.className = 'task-form';
  form.innerHTML = `
    <label>Title<input name="title" required maxlength="160" value="Build an editable room"></label>
    <label>Agent ID<input name="agentId" required maxlength="128" value="studio.agent"></label>
    <label class="task-objective">What should the agent do?<textarea name="objective" required maxlength="4000">Create or refine an editable room from already accepted project sources and assets. Do not finalize, export, or publish.</textarea></label>
    <fieldset><legend>What may the agent do?</legend>
      <label><input type="checkbox" name="capability" value="project.read" checked disabled> Read project</label>
      <label><input type="checkbox" name="capability" value="room.archetype.create" checked> Create room template</label>
      <label><input type="checkbox" name="capability" value="room.variant.create" checked> Create editable room</label>
      <label><input type="checkbox" name="capability" value="room.variant.intent.set" checked> Edit room intent</label>
      <label><input type="checkbox" name="capability" value="room.variant.resize" checked> Resize</label>
      <label><input type="checkbox" name="capability" value="room.variant.connectors.set" checked> Edit entrances and exits</label>
      <label><input type="checkbox" name="capability" value="room.variant.placements.add" checked> Add room contents</label>
      <label><input type="checkbox" name="capability" value="room.variant.placements.move" checked> Move room contents</label>
      <label><input type="checkbox" name="capability" value="room.variant.placements.remove" checked> Remove room contents</label>
      <label><input type="checkbox" name="capability" value="room.variant.validate"> Check room (never finalize)</label>
    </fieldset>
    <label>Maximum changes<input name="maxCommands" type="number" min="1" max="10000" value="40" required></label>
    <label>Agent access duration (hours)<input name="expiryHours" type="number" min="1" max="168" value="4" required></label>
    <label class="task-auto"><input name="autoAccept" type="checkbox"> Automatically accept up to 2 low-risk intent edits</label>
    <button type="submit">Create task</button>`;
  section.append(form); return section;
}

function renderTaskReview(entry) {
  const review = entry.review;
  const effectiveState = taskEffectiveState(entry);
  const levelCandidateReview = review?.kind === 'studio.level-candidate-review';
  const reviewEditable = review?.state === 'OPEN' && effectiveState === 'IN_REVIEW' && !levelCandidateReview && entry.task.authority?.origin !== 'TRUSTED_SERVICE_CHILD';
  const section = document.createElement('section'); section.className = 'task-review task-detail-section';
  section.dataset.taskSelectionKey = 'task-review';
  section.dataset.taskReviewContext = review ? JSON.stringify({
    reviewId: review.reviewId,
    reviewVersion: review.reviewVersion,
    state: review.state,
    branchHeadRevision: review.branchHeadRevision,
    items: review.items.map(({ changeId, disposition }) => [changeId, disposition]),
  }) : 'none';
  const heading = document.createElement('div'); heading.className = 'panel-heading';
  const title = document.createElement('h3'); title.textContent = review?.state === 'SUPERSEDED' ? 'Previous review' : 'Review task result';
  heading.append(title); section.append(heading);
  if (!review) {
    const copy = document.createElement('p'); copy.textContent = 'The task is still open. When the work is ready, either the agent or you can send the result to the project owner for review.';
    section.append(copy); return section;
  }
  const recordedConflicts = Array.isArray(review.conflicts) ? review.conflicts : [];
  const blockedReason = taskMergeBlockedReason(review);
  if (recordedConflicts.length) {
    section.dataset.taskReviewBlocked = 'conflict';
    const conflict = document.createElement('section'); conflict.className = 'task-conflict-summary';
    const conflictHeading = document.createElement('h4'); conflictHeading.textContent = 'Changes cannot be added';
    const explanation = document.createElement('p');
    explanation.textContent = 'The project changed the same item after this task began. Applying the agent result could overwrite newer work, so Studio has blocked it.';
    const affected = document.createElement('div'); affected.className = 'task-conflict-items';
    for (const item of recordedConflicts) {
      const row = document.createElement('small');
      const label = item.entityType === 'source' ? 'Affected source' : `Affected ${item.entityType}`;
      row.textContent = `${label}: ${item.entityId} · Recorded as ${item.code}`; affected.append(row);
    }
    const recommendation = document.createElement('p'); recommendation.className = 'task-conflict-recommendation';
    const recommendationLabel = document.createElement('strong'); recommendationLabel.textContent = 'Recommended: ';
    recommendation.append(recommendationLabel,
      'End this task without adding changes, then start a new task from the current project. This task remains available in history.');
    conflict.append(conflictHeading, explanation, affected, recommendation); section.append(conflict);
  }
  const ownerId = state.project?.snapshot.project.ownerId ?? 'project owner';
  const guidance = document.createElement('p'); guidance.className = 'task-review-guidance';
  guidance.textContent = recordedConflicts.length && reviewEditable
    ? 'You may still record whether you accept or reject the proposed idea. Saving that decision changes only this review; it cannot apply the conflicting result to the project.'
    : taskWasReverted(entry)
    ? 'Changes undone. The completed task and its review remain in the history.'
    : effectiveState === 'MERGED'
    ? 'Completed. The accepted changes are now part of the project, and the assigned agent can no longer change this task.'
    : effectiveState === 'CHANGES_REQUESTED'
      ? 'You asked for changes. The assigned agent remains blocked until you choose “Let agent continue”.'
      : review.state === 'SUPERSEDED' && effectiveState === 'ACTIVE'
        ? 'This is the previous review and its saved feedback. Further work is allowed; Studio does not start an agent. A new result must be submitted for a new review.'
      : review.state === 'SUPERSEDED' && effectiveState === 'PAUSED'
        ? 'This is the previous review and its saved feedback. The task is paused; the assigned agent cannot make changes until you allow it to continue. No new result is waiting for review.'
      : review.state === 'SUPERSEDED' && effectiveState === 'ANCESTOR_BLOCKED'
        ? 'This is the previous review and its saved feedback. The parent task blocks further work. No new result is waiting for review.'
      : ['REJECTED', 'CANCELLED'].includes(effectiveState)
        ? 'This task ended without adding more changes. Its review remains available as read-only history.'
        : effectiveState === 'EXPIRED'
          ? 'This task expired. Its review remains available as read-only history, and its agent access cannot resume.'
      : review.state === 'SUPERSEDED'
        ? 'This is the previous review and its saved feedback, kept as read-only history. A new result must be submitted for a new review.'
      : levelCandidateReview
        ? 'Waiting for your review. This immutable Candidate is read-only: the A4c create path does not authorize a review decision, merge, materialization, publication, or release.'
        : `Waiting for your review. Only the project owner (${ownerId}) can accept or reject these changes.`;
  section.append(guidance);
  const comparison = document.createElement('small'); comparison.className = 'task-inline-meta task-review-comparison';
  comparison.textContent = `Task started at project r${review.baseRevision} · Agent result r${review.branchHeadRevision} · Project when reviewed r${review.comparedMainRevision}`;
  section.append(comparison);
  const list = document.createElement('ol'); list.className = 'task-review-items';
  for (const item of review.items) {
    const row = document.createElement('li'); row.dataset.changeId = item.changeId;
    const copy = document.createElement('div');
    const roomTemplate = item.commandType === 'room.archetype.create'
      ? item.changes?.find((change) => change.entityType === 'room_archetype' && change.operation === 'created')
      : null;
    const strong = document.createElement('strong');
    // Legacy review items retain the exact ID, not the template's display name.
    // Never substitute today's project name for the item reviewed in this task.
    strong.textContent = roomTemplate ? `Add room template: ${roomTemplate.entityId}` : item.summary;
    const technical = document.createElement('small'); technical.className = 'task-inline-meta';
    technical.textContent = `Recorded action: ${item.commandType}`;
    copy.append(strong);
    if (roomTemplate) {
      const explanation = document.createElement('p'); explanation.className = 'task-review-description';
      explanation.textContent = !reviewEditable
        ? 'A reusable starting point for new rooms, not a finished room. The badge records your saved decision.'
        : recordedConflicts.length
          ? 'A reusable starting point for new rooms, not a finished room. You can record a decision, but this conflicting result cannot be added.'
          : 'A reusable starting point for new rooms, not a finished room. Accept selects this task proposal; completing the task adds it to the project.';
      copy.append(explanation);
    }
    copy.append(technical);
    let disposition;
    if (levelCandidateReview) {
      disposition = document.createElement('span'); disposition.className = 'task-review-disposition-readonly';
      disposition.textContent = item.disposition === 'PENDING' ? 'Pending · read-only' : item.disposition.replaceAll('_', ' ').toLowerCase();
    } else if (!reviewEditable || item.disposition === 'AUTO_ACCEPTED_BY_POLICY') {
      disposition = document.createElement('span'); disposition.className = 'task-review-disposition-readonly';
      disposition.dataset.disposition = item.disposition;
      disposition.textContent = {
        PENDING: 'Not reviewed', USER_ACCEPTED: 'Accepted', USER_REJECTED: 'Rejected',
        CHANGES_REQUESTED: 'Changes requested', AUTO_ACCEPTED_BY_POLICY: 'Accepted automatically under your task settings',
      }[item.disposition] ?? item.disposition.replaceAll('_', ' ').toLowerCase();
    } else {
      disposition = document.createElement('select'); disposition.dataset.taskReviewDisposition = item.changeId;
      disposition.dataset.taskFocusKey = `review-disposition-${item.changeId}`;
      for (const [value, label] of [
        ['PENDING', 'Pending'], ['USER_ACCEPTED', 'Accept'], ['USER_REJECTED', 'Reject'], ['CHANGES_REQUESTED', 'Request changes'],
      ]) {
        const option = document.createElement('option'); option.value = value; option.textContent = label; disposition.append(option);
      }
      disposition.value = item.disposition;
    }
    if (reviewEditable && item.disposition !== 'AUTO_ACCEPTED_BY_POLICY') {
      const label = document.createElement('label'); label.className = 'task-feedback-field task-item-feedback';
      label.append('Comment (optional)');
      const comment = document.createElement('textarea'); comment.rows = 2; comment.maxLength = 2000;
      comment.dataset.taskReviewReason = item.changeId;
      comment.dataset.taskFocusKey = `review-comment-${item.changeId}`;
      comment.value = item.reason ?? ''; label.append(comment); copy.append(label);
    } else if (item.reason) {
      const reason = document.createElement('p'); reason.className = 'task-review-reason'; reason.textContent = item.reason;
      copy.append(reason);
    }
    row.append(copy, disposition); list.append(row);
  }
  section.append(list);
  if (reviewEditable) {
    const label = document.createElement('label'); label.className = 'task-feedback-field';
    label.append('Feedback summary');
    const hint = document.createElement('small'); hint.textContent = 'Required when requesting changes. Explain what should be different.';
    const summary = document.createElement('textarea'); summary.rows = 3; summary.maxLength = 4000;
    summary.dataset.taskFeedbackSummary = ''; summary.dataset.taskFocusKey = 'review-feedback-summary';
    summary.setAttribute('aria-label', 'Feedback summary');
    label.append(hint, summary); section.append(label);
  }
  if (review.feedback) {
    const feedback = document.createElement('section'); feedback.className = 'task-saved-feedback';
    const heading = document.createElement('h4'); heading.textContent = 'Saved feedback';
    const summary = document.createElement('p'); summary.textContent = review.feedback.summary;
    const basis = document.createElement('small'); basis.className = 'task-inline-meta';
    basis.textContent = `For review version ${review.feedback.basisReviewVersion}`;
    feedback.append(heading, summary, basis); section.append(feedback);
  }
  if (reviewEditable) {
    const decide = document.createElement('button'); decide.type = 'button'; decide.dataset.taskControl = 'decide'; decide.dataset.taskFocusKey = 'review-decide'; decide.textContent = 'Save review decisions';
    const reject = document.createElement('button'); reject.type = 'button'; reject.className = 'secondary'; reject.dataset.taskControl = 'reject'; reject.dataset.taskFocusKey = 'review-reject'; reject.textContent = TASK_ACTION_LABELS.reject;
    const actions = document.createElement('div'); actions.className = 'task-review-actions';
    if (recordedConflicts.length) {
      reject.className = '';
      const rejectCopy = document.createElement('small'); rejectCopy.className = 'task-action-consequence';
      rejectCopy.textContent = 'Adds nothing to the project. The task remains in history and the assigned agent can no longer change it.';
      decide.className = 'secondary';
      const decideCopy = document.createElement('small'); decideCopy.className = 'task-action-consequence';
      decideCopy.textContent = 'Saves only your Accept or Reject choices. It does not change the project or unblock completion.';
      actions.append(reject, rejectCopy, decide, decideCopy);
    } else {
      const merge = document.createElement('button'); merge.type = 'button'; merge.className = 'secondary'; merge.dataset.taskControl = 'merge'; merge.dataset.taskFocusKey = 'review-merge'; merge.textContent = 'Add accepted changes and complete task';
      merge.disabled = Boolean(blockedReason); merge.title = blockedReason ?? 'Add the accepted changes to the project and complete this task.';
      actions.append(decide, merge);
      if (blockedReason) {
        const note = document.createElement('p'); note.className = 'task-action-note'; note.textContent = blockedReason; actions.append(note);
      }
      actions.append(reject);
    }
    section.append(actions);
  } else if (effectiveState === 'MERGED' && review.mergeId && !taskWasReverted(entry)) {
    const note = document.createElement('p'); note.className = 'task-action-note';
    note.textContent = 'You can undo the project changes from this task without deleting its task or review history.';
    const revert = document.createElement('button'); revert.type = 'button'; revert.className = 'secondary'; revert.dataset.taskControl = 'revert'; revert.dataset.taskFocusKey = 'review-revert'; revert.textContent = 'Undo task changes'; section.append(note, revert);
  }
  return section;
}

function renderTaskList() {
  const list = document.createElement('section'); list.className = 'task-list surface-card'; list.dataset.taskView = 'list';
  const header = document.createElement('div'); header.className = 'task-list-header';
  const copy = document.createElement('div'); const listHeading = document.createElement('h2'); listHeading.textContent = 'Tasks';
  const help = document.createElement('p'); help.textContent = 'Choose a task to see who acts next, or create a new task.'; copy.append(listHeading, help);
  const create = document.createElement('button'); create.type = 'button'; create.dataset.taskControl = 'open-create'; create.textContent = 'Create task';
  create.disabled = state.tasksAvailability !== 'AVAILABLE';
  if (create.disabled) create.title = 'Task creation stays unavailable until the saved task projection can be read.';
  header.append(copy, create); list.append(header);
  if (state.tasksAvailability !== 'AVAILABLE') {
    list.append(emptyState('Task status unavailable', 'Studio could not read the saved task projection and will not present it as empty. Refresh before creating or acting on tasks.'));
    return list;
  }
  if (!state.tasks.length) {
    list.append(emptyState('No delegated tasks', 'Create a task. Finalize, export, and publish remain unavailable.'));
    return list;
  }
  const items = document.createElement('div'); items.className = 'task-list-items';
  for (const entry of state.tasks) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'task-list-item secondary';
    button.dataset.taskControl = 'select'; button.dataset.taskId = entry.task.taskId;
    button.dataset.taskOrigin = entry.task.authority?.origin ?? 'HUMAN_ROOT';
    const strong = document.createElement('strong'); strong.textContent = entry.task.title;
    const presentation = taskWorkflowPresentation(entry);
    const attention = taskAttentionPresentation(entry); button.dataset.taskAttention = attention?.kind ?? 'NONE';
    let callout = null;
    if (attention) {
      callout = document.createElement('span'); callout.className = 'task-list-attention';
      const label = document.createElement('strong'); label.textContent = attention.label;
      const detail = document.createElement('span'); detail.textContent = attention.summary; callout.append(label, detail);
    }
    const small = document.createElement('small'); small.textContent = `${presentation.actor} acts next · ${presentation.next}`;
    button.append(strong, taskStateBadge(entry));
    if (entry.task.authority?.origin === 'TRUSTED_SERVICE_CHILD') {
      const origin = document.createElement('span'); origin.className = 'status-pill'; origin.textContent = 'Service-derived child task'; button.append(origin);
    }
    if (callout) button.append(callout); button.append(small); items.append(button);
  }
  list.append(items); return list;
}

function renderTaskDetail(selected) {
  const detail = document.createElement('section'); detail.className = 'task-detail surface-card'; detail.dataset.taskView = 'detail';
  detail.dataset.taskContext = `${state.project?.projectId}:${selected.task.taskId}`;
  detail.dataset.taskOrigin = selected.task.authority?.origin ?? 'HUMAN_ROOT';
  detail.dataset.taskScroll = 'detail';
  detail.dataset.taskSelectionKey = 'task-detail';
  const heading = document.createElement('div'); heading.className = 'panel-heading';
  const headCopy = document.createElement('div'); const selectedEyebrow = document.createElement('p'); selectedEyebrow.className = 'eyebrow'; selectedEyebrow.textContent = 'Selected task';
  const taskTitle = document.createElement('h2'); taskTitle.textContent = selected.task.title;
  const objective = document.createElement('p'); objective.textContent = selected.task.objective; headCopy.append(selectedEyebrow, taskTitle, objective);
  const headingActions = document.createElement('div'); headingActions.className = 'task-detail-header-actions';
  const back = document.createElement('button'); back.type = 'button'; back.className = 'studio-back-button secondary'; back.dataset.taskControl = 'back-to-list'; back.dataset.taskFocusKey = 'back-to-list'; back.textContent = 'Back to Agent tasks';
  headingActions.append(taskStateBadge(selected)); heading.append(headCopy, headingActions); detail.append(back, heading);
  const presentation = taskWorkflowPresentation(selected);
  const reviewHasConflict = presentation.state === 'IN_REVIEW'
    && selected.review?.state === 'OPEN' && selected.review.conflicts?.length;
  const workflow = document.createElement('section'); workflow.className = 'task-workflow-state';
  if (reviewHasConflict) workflow.dataset.taskAttention = 'CONFLICT';
  workflow.dataset.taskSelectionKey = 'current-step';
  const workflowHeading = document.createElement('h3'); workflowHeading.textContent = reviewHasConflict ? 'Decision needed' : 'Current step';
  const actor = document.createElement('p'); actor.className = 'task-next-step'; actor.textContent = `Who acts next: ${presentation.actor}. ${presentation.next}`;
  const consequence = document.createElement('p'); consequence.textContent = `What happens next: ${presentation.consequence}`; workflow.append(workflowHeading, actor, consequence); detail.append(workflow);
  if (reviewHasConflict) detail.append(renderTaskReview(selected));
  if (taskMayLoadProcessingAdoption(selected)) detail.append(renderProcessingAdoption(selected));
  const reviewIsCurrent = !reviewHasConflict && presentation.state === 'IN_REVIEW'
    && selected.review?.state === 'OPEN' && selected.review.kind !== 'studio.level-candidate-review'
    && selected.task.authority?.origin !== 'TRUSTED_SERVICE_CHILD';
  if (reviewIsCurrent) detail.append(renderTaskReview(selected));
  const factsSection = document.createElement('section'); factsSection.className = 'task-facts-compact';
  const factsHeading = document.createElement('h3'); factsHeading.textContent = 'Task facts';
  const facts = document.createElement('dl'); facts.className = 'policy-details';
  facts.dataset.taskSelectionKey = 'task-facts';
  const reservedCommands = selected.task.reservedForChildren?.commands ?? 0;
  const chargedCommands = selected.task.usage?.commands ?? 0;
  const usedCommands = Math.max(0, chargedCommands - reservedCommands);
  const availableCommands = Math.max(0, selected.task.budget.maxCommands - chargedCommands);
  for (const [label, value] of [
    ['Assigned agent', selected.task.agentId],
    ['Agent may', selected.task.capabilities.map((capability) => TASK_CAPABILITY_LABELS[capability] ?? capability).join(', ')],
    ['Agent access ends', new Date(selected.task.expiresAt).toLocaleString()],
    ['Usage', `${usedCommands} used · ${reservedCommands} reserved for child tasks · ${availableCommands} still available`],
  ]) { const term = document.createElement('dt'); term.textContent = label; const desc = document.createElement('dd'); desc.textContent = value; facts.append(term, desc); }
  factsSection.append(factsHeading, facts); detail.append(factsSection);
  const lineage = selected.task.authority?.lineage;
  if (lineage) {
    const authority = document.createElement('section'); authority.className = 'task-workflow-state'; authority.dataset.taskAuthorityLineage = 'read-only';
    const authorityHeading = document.createElement('h3'); authorityHeading.textContent = 'Authority lineage';
    const lineageFacts = document.createElement('dl'); lineageFacts.className = 'policy-details';
    for (const [label, value] of [
      ['Origin', 'Restricted child task derived by Studio'],
      ['Parent / root task', `${lineage.parentTaskId} / ${lineage.rootTaskId}`],
      ['Exact parent head', `r${lineage.parentHeadRevision}`],
      ['Reserved command budget', `${lineage.reservation?.maxCommands ?? 0}`],
      ['Not authorized', 'Auto-accept, further child derivation, review decisions or merge, Main writes, materialization, repository writes, publication, and release'],
    ]) { const term = document.createElement('dt'); term.textContent = label; const desc = document.createElement('dd'); desc.textContent = value; lineageFacts.append(term, desc); }
    authority.append(authorityHeading, lineageFacts); detail.append(authority);
  }
  const technical = document.createElement('details'); technical.className = 'task-technical-details';
  technical.dataset.taskDisclosureKey = 'task-technical';
  const technicalSummary = document.createElement('summary'); technicalSummary.textContent = 'Task IDs and limits';
  technicalSummary.dataset.taskFocusKey = 'task-technical-summary';
  const technicalFacts = document.createElement('dl'); technicalFacts.className = 'policy-details';
  for (const [label, value] of [
    ['Isolated work ID', selected.task.branchId], ['Starting / current revision', `r${selected.task.baseRevision} / r${selected.task.headRevision}`],
    ['Capability IDs', selected.task.capabilities.join(', ')], ['Command budget', `${selected.task.usage?.commands ?? 0}/${selected.task.budget.maxCommands} commands`],
  ]) { const term = document.createElement('dt'); term.textContent = label; const desc = document.createElement('dd'); desc.textContent = value; technicalFacts.append(term, desc); }
  technical.append(technicalSummary, technicalFacts); detail.append(technical);
  const controls = document.createElement('div'); controls.className = 'task-controls';
  const actions = presentation.state === 'ACTIVE' ? ['pause', ...(taskHasSavedChanges(selected) ? ['submit-review'] : []), 'cancel']
    : presentation.state === 'PAUSED' ? ['resume', 'cancel']
      : presentation.state === 'CHANGES_REQUESTED' ? ['resume', 'cancel']
        : presentation.state === 'EXPIRED' ? ['cancel'] : [];
  for (const action of actions) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.taskControl = action; button.dataset.taskFocusKey = `task-action-${action}`; button.textContent = TASK_ACTION_LABELS[action] ?? action.replace('-', ' '); if (action === 'cancel') button.className = 'secondary'; controls.append(button);
  }
  detail.append(controls);
  const timelineHeading = document.createElement('h3'); timelineHeading.textContent = 'Progress';
  const timeline = document.createElement('ol'); timeline.className = 'task-timeline';
  timeline.dataset.taskSelectionKey = 'task-timeline';
  for (const [eventIndex, event] of selected.timeline.entries()) {
    const item = document.createElement('li'); const copy = document.createElement('div');
    const strong = document.createElement('strong'); strong.textContent = TASK_EVENT_LABELS[event.type] ?? 'Task activity updated';
    const small = document.createElement('small'); small.textContent = `${new Date(event.occurredAt).toLocaleTimeString()} · ${taskEventActorLabel(selected, event)}`;
    const technicalEvent = document.createElement('small'); technicalEvent.className = 'task-inline-meta';
    technicalEvent.dataset.taskEventIndex = String(eventIndex);
    technicalEvent.textContent = `${event.type} · work version ${event.branchRevision ?? '—'}`;
    copy.append(strong, small, technicalEvent); item.append(copy); timeline.append(item);
  }
  detail.append(timelineHeading, timeline);
  if (!reviewHasConflict && !reviewIsCurrent) detail.append(renderTaskReview(selected));
  return detail;
}

function renderTasks() {
  if (state.taskUi.view === 'create') return renderTaskComposer();
  if (state.taskUi.view === 'detail') {
    const selected = state.tasks.find(({ task }) => task.taskId === state.taskUi.selectedTaskId);
    if (selected) return renderTaskDetail(selected);
    state.taskUi.view = 'list'; state.taskUi.selectedTaskId = null;
  }
  return renderTaskList();
}

function reconcileTaskUiAfterRefresh() {
  if (state.taskUi.view !== 'detail') {
    state.taskUi.selectedTaskId = null;
    state.taskAdoption = null;
    return;
  }
  if (!state.tasks.some(({ task }) => task.taskId === state.taskUi.selectedTaskId)) {
    taskSelectionGeneration += 1;
    state.taskUi.selectedTaskId = null;
    state.taskUi.view = 'list';
    state.taskAdoption = null;
    state.taskDomState = null;
  }
}

function hasLiveTaskComposer() {
  return state.workspace === 'tasks'
    && state.taskUi.view === 'create'
    && elements['workspace-content'].dataset.renderedProjectId === state.project?.projectId
    && Boolean(elements['workspace-content'].querySelector('[data-task-view="create"]'));
}

function renderCollection(items, workspace) {
  if (items.length === 0) {
    const messages = {
      sources: ['No sources registered', 'Register an atlas candidate with its prompt, seed, and artifact URI.'],
      assets: ['No assets defined', 'Cut a registered source into semantic surfaces, props, and items.'],
      rooms: ['Room designer arrives next', 'Room templates, hallways, and set dressing remain explicit future commands.'],
      levels: ['Level composer arrives later', 'Levels will compose approved room revisions through the existing compiler contract.'],
    };
    return emptyState(...messages[workspace]);
  }
  const grid = document.createElement('div');
  grid.className = 'card-grid';
  if (workspace === 'assets') grid.classList.add('asset-grid');
  for (const item of items) {
    if (workspace === 'assets') {
      const assetCard = card(item.name, item.kind, `Crop ${item.region.width}×${item.region.height} at ${item.region.x}, ${item.region.y}.`, [
        ['ID', item.id], ['Source', item.sourceId], ['Status', item.status], ['Role', item.properties.role],
      ]);
      assetCard.classList.add('asset-card');
      assetCard.dataset.assetId = item.id;
      assetCard.prepend(assetPreview(item));
      grid.append(assetCard);
    }
  }
  return grid;
}

function backupNode(tag, className = '', textContent = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent) node.textContent = textContent;
  return node;
}

function formatBackupDate(value, fallback = 'Not yet') {
  return value ? new Date(value).toLocaleString() : fallback;
}

function formatBackupBytes(value) {
  if (!Number.isSafeInteger(value)) return '—';
  if (value < 1024) return `${value} bytes`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KiB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MiB`;
}

function captureBackupDomState() {
  const root = elements['workspace-content'].querySelector('[data-backup-workspace]');
  if (!root) { state.backupDomState = null; return; }
  const active = root.contains(document.activeElement)
    ? document.activeElement.closest('[data-backup-focus-key]') : null;
  state.backupDomState = {
    context: root.dataset.backupContext,
    focusKey: active?.dataset.backupFocusKey ?? null,
    scrollTop: root.querySelector('[data-backup-scroll]')?.scrollTop ?? 0,
    disclosures: [...root.querySelectorAll('[data-backup-disclosure-key][open]')]
      .map(({ dataset }) => dataset.backupDisclosureKey),
  };
}

function restoreBackupDomState() {
  const root = elements['workspace-content'].querySelector('[data-backup-workspace]');
  const retained = state.backupDomState;
  if (!root || !retained || retained.context !== root.dataset.backupContext) return;
  const scroller = root.querySelector('[data-backup-scroll]');
  if (scroller) scroller.scrollTop = retained.scrollTop;
  for (const details of root.querySelectorAll('[data-backup-disclosure-key]')) {
    details.open = retained.disclosures.includes(details.dataset.backupDisclosureKey);
  }
  if (retained.focusKey) {
    root.querySelector(`[data-backup-focus-key="${CSS.escape(retained.focusKey)}"]`)
      ?.focus({ preventScroll: true });
  }
}

function backupCandidateNote() {
  const note = backupNode('p', 'backup-candidate-note', BACKUP_CANDIDATE_STATUS);
  note.setAttribute('role', 'note');
  return note;
}

function backupSafetyCard(tone, title, consequence) {
  const section = backupNode('section', 'backup-safety surface-card');
  section.dataset.tone = tone;
  const eyebrow = backupNode('p', 'eyebrow', 'Current safety');
  const heading = backupNode('h2', '', title);
  const body = backupNode('p', '', consequence);
  section.append(eyebrow, heading, body);
  return section;
}

function backupFacts(entries) {
  const facts = backupNode('dl', 'policy-details backup-facts');
  for (const [label, value] of entries) {
    const term = backupNode('dt', '', label);
    const description = backupNode('dd', '', value ?? '—');
    facts.append(term, description);
  }
  return facts;
}

function renderBackupOperation(value) {
  const presentation = backupOperationPresentation(value);
  const section = backupNode('section', 'backup-operation surface-card');
  section.dataset.tone = presentation.tone;
  section.setAttribute('aria-live', 'polite');
  const heading = backupNode('div', 'backup-section-heading');
  const copy = backupNode('div');
  copy.append(
    backupNode('p', 'eyebrow', 'Current durable operation'),
    backupNode('h2', '', presentation.title),
    backupNode('p', '', presentation.consequence),
  );
  if (value.failure) {
    const finding = backupNode('p', 'backup-operation-finding');
    finding.append(
      backupNode('strong', '', `${value.failure.code}: `),
      document.createTextNode(value.failure.message),
    );
    const remediation = value.status === 'INTERRUPTED'
      ? 'No cleanup control is available here. Check the exact backup health before starting a fresh allowed action.'
      : 'Resolve the safe finding, then retry the same action from the available backup controls.';
    copy.append(finding, backupNode('p', 'backup-operation-remediation', remediation));
  }
  const status = backupNode('span', 'status-pill', value.status);
  status.dataset.state = value.status;
  heading.append(copy, status);
  const progress = document.createElement('progress');
  progress.max = value.progress.total;
  progress.value = value.progress.current;
  progress.setAttribute('aria-label', `${value.progress.current} of ${value.progress.total} durable steps completed`);
  const technical = document.createElement('details');
  technical.className = 'backup-technical-details';
  technical.dataset.backupDisclosureKey = `operation-${value.operationId}`;
  const summary = backupNode('summary', '', 'Technical details');
  summary.dataset.backupFocusKey = `operation-${value.operationId}-summary`;
  technical.append(summary, backupFacts([
    ['Action', value.kind],
    ['Phase', value.phase],
    ['Operation ID', value.operationId],
    ['Backup ID', value.backupId],
    ['Restored copy ID', value.restoredCopyId],
    ['Updated', formatBackupDate(value.updatedAt)],
    ['Failure code', value.failure?.code ?? null],
  ]));
  section.append(heading, progress, technical);
  return section;
}

function backupDestinationControl(destinations, selectedId, purpose) {
  if (destinations.length <= 1) {
    const label = backupNode('strong', 'backup-destination-label', destinations[0]?.label ?? 'No safe destination configured');
    label.dataset.backupDestination = purpose;
    return label;
  }
  const wrapper = backupNode('label', 'backup-destination-select');
  wrapper.append(backupNode('span', '', purpose === 'create' ? 'Backup destination' : 'New copy destination'));
  const select = document.createElement('select');
  select.dataset.backupControl = 'true';
  select.dataset.backupDestination = purpose;
  select.dataset.backupFocusKey = `${purpose}-destination`;
  for (const destination of destinations) {
    const option = document.createElement('option');
    option.value = destination.destinationId;
    option.textContent = destination.label;
    select.append(option);
  }
  select.value = selectedId;
  wrapper.append(select);
  return wrapper;
}

function renderBackupCreateAction() {
  const section = backupNode('section', 'backup-create surface-card');
  const heading = backupNode('div');
  heading.append(
    backupNode('p', 'eyebrow', 'Protected snapshot'),
    backupNode('h2', '', 'Create a verified backup'),
    backupNode('p', '', 'The request is saved durably before protected copying begins.'),
  );
  const controls = backupNode('div', 'backup-primary-actions');
  controls.append(backupDestinationControl(
    state.backupOverview.backupDestinations,
    state.backupUi.createDestinationId,
    'create',
  ));
  const create = backupNode('button', '', 'Create backup now');
  create.type = 'button';
  create.dataset.backupControl = 'true';
  create.dataset.backupAllowed = String(Boolean(state.backupUi.createDestinationId));
  create.dataset.backupOperationKind = 'CREATE';
  create.dataset.backupFocusKey = 'create-backup';
  create.disabled = state.backupMutationPending || !state.backupUi.createDestinationId;
  controls.append(create);
  section.append(heading, controls);
  return section;
}

function renderBackupList() {
  const section = backupNode('section', 'backup-list surface-card');
  const heading = backupNode('div', 'backup-section-heading');
  const copy = backupNode('div');
  copy.append(
    backupNode('p', 'eyebrow', 'Available backups'),
    backupNode('h2', '', state.backupOverview.backups.length ? 'Choose a backup' : 'No verified backup yet.'),
    backupNode('p', '', state.backupOverview.backups.length
      ? state.backupOverview.backupWindow.truncated
        ? 'Showing the 100 most recently registered backups. Older backups are outside this first candidate view.'
        : 'Open one backup to verify it, test recovery, or restore a separate copy.'
      : 'Create the first protected backup when you are ready.'),
  );
  heading.append(copy, backupNode('span', 'count', String(state.backupOverview.backups.length)));
  section.append(heading);
  if (!state.backupOverview.backups.length) return section;
  const list = backupNode('ul', 'backup-list-items');
  list.dataset.backupScroll = 'true';
  for (const backup of state.backupOverview.backups) {
    const presentation = backupHealthPresentation(backup);
    const button = backupNode('button', 'backup-list-item');
    button.type = 'button';
    button.dataset.backupControl = 'true';
    button.dataset.backupAllowed = 'true';
    button.dataset.backupSelect = backup.backupId;
    button.dataset.backupFocusKey = `backup-${backup.backupId}`;
    button.dataset.tone = presentation.tone;
    const title = backupNode('strong', '', presentation.title);
    const status = backupNode('span', 'status-pill', presentation.label);
    const detail = backupNode('small', '', `${backup.destinationLabel} · verified ${formatBackupDate(backup.lastVerifiedAt)}`);
    button.append(title, status, detail);
    const item = document.createElement('li');
    item.append(button);
    list.append(item);
  }
  section.append(list);
  return section;
}

function renderBackupDetail(backup) {
  const presentation = backupHealthPresentation(backup);
  const section = backupNode('section', 'backup-detail surface-card');
  section.dataset.tone = presentation.tone;
  const heading = backupNode('div', 'backup-section-heading');
  const copy = backupNode('div');
  copy.append(
    backupNode('p', 'eyebrow', 'Selected backup'),
    backupNode('h2', '', presentation.title),
    backupNode('p', '', presentation.consequence),
    backupNode('span', 'status-pill', presentation.label),
  );
  const back = backupNode('button', 'studio-back-button secondary', 'Back to Backups');
  back.type = 'button';
  back.dataset.backupControl = 'true';
  back.dataset.backupAllowed = 'true';
  back.dataset.backupBack = 'true';
  back.dataset.backupFocusKey = 'back-to-backups';
  heading.append(copy);

  const allowed = backupAllowedActions(backup);
  const actions = backupNode('div', 'backup-detail-actions');
  for (const [kind, label, enabled] of [
    ['VERIFY', 'Verify again', allowed.verify],
    ['RECOVERY_TEST', 'Test recovery', allowed.recoveryTest],
  ]) {
    const button = backupNode('button', kind === 'VERIFY' ? 'secondary' : '', label);
    button.type = 'button';
    button.dataset.backupControl = 'true';
    button.dataset.backupAllowed = String(enabled);
    button.dataset.backupOperationKind = kind;
    button.dataset.backupId = backup.backupId;
    button.dataset.backupFocusKey = `${kind.toLowerCase()}-${backup.backupId}`;
    button.disabled = state.backupMutationPending || !enabled;
    actions.append(button);
  }
  const restore = backupNode('div', 'backup-restore-action');
  restore.append(backupDestinationControl(
    state.backupOverview.restoreDestinations,
    state.backupUi.restoreDestinationId,
    'restore',
  ));
  const restoreButton = backupNode('button', '', 'Restore as a new working copy');
  restoreButton.type = 'button';
  restoreButton.dataset.backupControl = 'true';
  restoreButton.dataset.backupAllowed = String(
    allowed.restoreAsCopy && Boolean(state.backupUi.restoreDestinationId),
  );
  restoreButton.dataset.backupOperationKind = 'RESTORE_AS_COPY';
  restoreButton.dataset.backupId = backup.backupId;
  restoreButton.dataset.backupFocusKey = `restore-${backup.backupId}`;
  restoreButton.disabled = state.backupMutationPending
    || !allowed.restoreAsCopy
    || !state.backupUi.restoreDestinationId;
  restore.append(restoreButton);
  actions.append(restore);

  const technical = document.createElement('details');
  technical.className = 'backup-technical-details';
  technical.dataset.backupDisclosureKey = `backup-${backup.backupId}`;
  const summary = backupNode('summary', '', 'Technical details');
  summary.dataset.backupFocusKey = `backup-${backup.backupId}-summary`;
  technical.append(summary, backupFacts([
    ['Backup ID', backup.backupId],
    ['Destination', backup.destinationLabel],
    ['Health', backup.health],
    ['Manifest identity', backup.manifestIdentity],
    ['Protected items', backup.itemCount?.toLocaleString() ?? null],
    ['Protected bytes', formatBackupBytes(backup.byteCount)],
    ['Registered', formatBackupDate(backup.registeredAt)],
    ['Last verified', formatBackupDate(backup.lastVerifiedAt)],
    ['Last recovery test', formatBackupDate(backup.lastRecoveryTestedAt)],
  ]));
  section.append(back, heading, actions, technical);
  return section;
}

function renderBackups() {
  const root = backupNode('div', 'backup-workspace');
  root.dataset.backupWorkspace = 'true';
  root.dataset.backupContext = `${state.backupOverview.state}:${state.backupUi.view}:${state.backupUi.selectedBackupId ?? 'none'}`;
  root.setAttribute('aria-busy', String(state.backupMutationPending));
  root.append(backupCandidateNote());
  if (state.backupOverview.state === 'OPERATIONS_UNAVAILABLE') {
    root.append(backupSafetyCard(
      'problem',
      'Backups are unavailable.',
      'Existing work remains open. Restart Studio from a controlling terminal and check the configured backup service.',
    ));
    return root;
  }
  if (state.backupOverview.state === 'OPERATOR_LOCKED') {
    root.append(backupSafetyCard(
      'pending',
      'Unlock backup controls.',
      'Use the one-time code shown by the local Studio launcher. No backup details are shown before unlock.',
    ));
    const form = backupNode('form', 'backup-unlock surface-card');
    form.dataset.backupUnlockForm = 'true';
    const label = backupNode('label');
    label.append(backupNode('span', '', 'One-time launcher code'));
    const input = document.createElement('input');
    input.type = 'password';
    input.name = 'bootstrapSecret';
    input.autocomplete = 'off';
    input.required = true;
    input.dataset.backupControl = 'true';
    input.dataset.backupFocusKey = 'unlock-code';
    label.append(input);
    const submit = backupNode('button', '', 'Unlock backup controls');
    submit.type = 'submit';
    submit.dataset.backupControl = 'true';
    submit.dataset.backupAllowed = 'true';
    submit.dataset.backupFocusKey = 'unlock-submit';
    const status = backupNode('p', 'backup-form-status');
    status.dataset.backupUnlockStatus = 'true';
    status.setAttribute('aria-live', 'polite');
    form.append(label, submit, status);
    root.append(form);
    return root;
  }
  root.append(backupSafetyCard(
    'healthy',
    'Backups protect a separate copy of this workspace.',
    'Healthy backups stay quiet. Restore creates a new inactive copy and never changes the active workspace.',
  ));
  root.append(renderBackupCreateAction());
  const current = currentBackupOperation(state.backupOverview);
  if (current) root.append(renderBackupOperation(current));
  const selected = state.backupOverview.backups
    .find(({ backupId }) => backupId === state.backupUi.selectedBackupId);
  if (state.backupUi.view === 'detail' && selected) root.append(renderBackupDetail(selected));
  else root.append(renderBackupList());
  return root;
}

function inspectActivityEvent(event, { current = false } = {}) {
  const target = current ? event.presentation?.currentReview : event.presentation?.inspect;
  if (target?.type === 'review' || (current && target?.reviewId)) {
    goLibrary({ view: 'review', contentKind: 'review', proposalId: target.reviewId, proposalVersion: target.reviewVersion, readOnly: !current });
    return;
  }
  state.activityUi = { eventId: event.id, event: structuredClone(event), context: libraryDomSnapshot() };
  renderWorkspace(); window.scrollTo(0, 0);
}
function renderActivityWorkspace() {
  const root = document.createElement('section'); root.className = 'studio-activity';
  const selected = state.activityUi.eventId ? state.activityUi.event : null;
  if (selected) {
    const back = document.createElement('button'); back.type = 'button'; back.className = 'studio-back-button secondary'; back.textContent = 'Back to Activity';
    back.addEventListener('click', () => { const saved = state.activityUi.context; state.activityUi = { eventId: null, context: null }; renderWorkspace(); restoreLibrarySnapshot(saved); });
    root.append(back);
    const notice = document.createElement('p'); notice.className = 'review-readonly-notice'; notice.textContent = 'Read-only recorded event. Earlier decisions and feedback are preserved.'; root.append(notice);
    const event = structuredClone(selected); if (event.presentation) event.presentation.inspect = null;
    root.append(renderActivityRows({ events: [event], onInspect: inspectActivityEvent }));
    return root;
  }
  const heading = document.createElement('h2'); heading.textContent = 'Activity'; root.append(heading);
  const explanation = document.createElement('p'); explanation.className = 'library-muted'; explanation.textContent = 'What changed, who acted, and what happened. Newest first.'; root.append(explanation);
  const events = state.activity.map(event => {
    const value = structuredClone(event), id = value.presentation?.inspect?.reviewId;
    const group = state.project?.snapshot.reviewLibrary?.groups.find(group => group.reviewId === id);
    if (group && ['PENDING','CHANGES_REQUESTED'].includes(group.status)) value.presentation.currentReview = { type: 'review', reviewId: id, reviewVersion: group.reviewVersion };
    return value;
  });
  root.append(renderActivityRows({ events, onInspect: inspectActivityEvent }));
  const completed = libraryAllGroups().filter(group => !group.pending && group.contentKind !== 'review');
  if (completed.length) {
    const earlier = document.createElement('details'); earlier.dataset.legacyReviewHistory = ''; earlier.className = 'activity-legacy-history';
    const summary = document.createElement('summary'); summary.textContent = 'Earlier completed reviews'; earlier.append(summary, renderLibraryHistory({ groups: completed })); root.append(earlier);
  }
  return root;
}

function workspaceRenderFingerprint() {
  if (state.workspace === 'backups') {
    return JSON.stringify({
      workspace: state.workspace,
      backupOverview: state.backupOverview,
      backupUi: state.backupUi,
      backupMutationPending: state.backupMutationPending,
    });
  }
  return JSON.stringify({
    projectId: state.project?.projectId ?? null,
    revision: state.project?.revision ?? null,
    workspace: state.workspace,
    snapshot: state.project?.snapshot ?? null,
    activity: state.workspace === 'activity' ? state.activity : null,
    sourceIntakes: state.workspace === 'sources' ? state.sourceIntakes : null,
    sourceDraft: state.workspace === 'sources' ? state.sourceDraft : null,
    resumingIntakeId: state.workspace === 'sources' ? state.resumingIntakeId : null,
    sourcesUi: state.workspace === 'sources' ? state.sourcesUi : null,
    cutter: state.workspace === 'sources' ? state.cutter : null,
    cutterJob: state.workspace === 'sources' ? state.cutterJob : null,
    cutterJobEvents: state.workspace === 'sources' ? state.cutterJobEvents : null,
    cutterPending: state.cutterPending,
    assetMutationPending: state.assetMutationPending,
    roomMutationPending: state.roomMutationPending,
    taskMutationPending: state.taskMutationPending,
    tasks: ['overview', 'tasks'].includes(state.workspace) ? state.tasks : null,
    tasksAvailability: ['overview', 'tasks'].includes(state.workspace) ? state.tasksAvailability : null,
    taskUi: state.workspace === 'tasks' ? state.taskUi : null,
    taskAdoption: state.workspace === 'tasks' && state.taskUi.view === 'detail'
      ? state.taskAdoption
      : null,
    taskAdoptionAttempt: state.workspace === 'tasks' && state.taskUi.view === 'detail'
      ? (() => {
        const selected = state.tasks.find(({ task }) => task.taskId === state.taskUi.selectedTaskId);
        if (!selected) return null;
        const presentation = processingAdoptionPresentation({
          projection: selectedTaskAdoptionProjection(state.project?.projectId, selected.task.taskId),
          activity: state.activity,
          projectId: state.project?.projectId,
          taskId: selected.task.taskId,
        });
        return [presentation.attempt, presentation.laterAttempt]
          .filter(Boolean)
          .map(({ id, status, occurredAt }) => ({ id, status, occurredAt }));
      })()
      : null,
    backupOverview: state.workspace === 'backups' ? state.backupOverview : null,
    backupUi: state.workspace === 'backups' ? state.backupUi : null,
    backupMutationPending: state.workspace === 'backups' ? state.backupMutationPending : false,
    libraryUi: state.workspace === 'assets' ? { projectId: libraryUi.projectId, route: libraryUi.route, tab: libraryUi.tab, filters: libraryUi.filters } : null,
    assetUi: state.workspace === 'assets' ? {
      search: state.assetUi.search,
      kind: state.assetUi.kind,
      lifecycle: state.assetUi.lifecycle,
      findingSeverity: state.assetUi.findingSeverity,
      selectedProposalId: state.assetUi.selectedProposalId,
      selectedAssetId: state.assetUi.selectedAssetId,
      decisionDrafts: state.assetUi.decisionDrafts,
      decisionContext: state.assetUi.decisionContext,
      dirty: state.assetUi.dirty,
      conflict: state.assetUi.conflict,
    } : null,
    roomUi: state.workspace === 'rooms' ? {
      activeTool: state.roomUi.activeTool,
      dockPanel: state.roomUi.dockPanel,
      lastShapeEdit: state.roomUi.lastShapeEdit,
      shapeDraft: state.roomUi.shapeDraft,
      shapeConflict: state.roomUi.shapeConflict,
      selectedRoomVariantId: state.roomUi.selectedRoomVariantId,
      selectedPlacementId: state.roomUi.selectedPlacementId,
      selectedConnectorId: state.roomUi.selectedConnectorId,
      selectedFinding: state.roomUi.selectedFinding,
      selectedPaletteAssetId: state.roomUi.selectedPaletteAssetId,
      previewAssetId: state.roomUi.previewAssetId,
      selectedProposalId: state.roomUi.selectedProposalId,
      paletteSearch: state.roomUi.paletteSearch,
      zoom: state.roomUi.zoom,
      zoomPercent: state.roomUi.zoomPercent,
      placementRotation: state.roomUi.placementRotation,
      placementHover: state.roomUi.placementHover,
      placementGesture: state.roomUi.placementGesture ? {
        projectId: state.roomUi.placementGesture.projectId,
        projectRevision: state.roomUi.placementGesture.projectRevision,
        roomVariantId: state.roomUi.placementGesture.roomVariantId,
        roomVersion: state.roomUi.placementGesture.roomVersion,
        placementId: state.roomUi.placementGesture.placementId,
        anchor: state.roomUi.placementGesture.anchor,
        rotation: state.roomUi.placementGesture.rotation,
      } : null,
      pendingPlacementAdd: state.roomUi.pendingPlacementAdd,
      layers: state.roomUi.layers,
      decisionDrafts: state.roomUi.decisionDrafts,
      decisionContext: state.roomUi.decisionContext,
      dirty: state.roomUi.dirty,
      conflict: state.roomUi.conflict,
    } : null,
    sourceMutationPending: state.sourceMutationPending,
    labResult: state.workspace === 'overview' ? state.labResult : null,
  });
}

function renderWorkspaceHeader() {
  const project = state.project?.snapshot.project;
  if (state.workspace === 'backups') {
    elements['project-name'].textContent = 'Workspace backups';
    elements['project-description'].textContent = 'Create, verify, recovery-test, or restore a separate inactive copy through the local protected workflow.';
    elements['project-status'].textContent = 'candidate';
    elements['revision-label'].textContent = 'Local operator control';
    return;
  }
  elements['project-name'].textContent = project?.name || 'No project selected';
  elements['project-description'].textContent = project?.description || 'Create the safe demo project to see the shared command core in action.';
  elements['project-status'].textContent = project?.status || 'empty';
  elements['revision-label'].textContent = state.project ? `Revision ${state.project.revision}` : 'Revision —';
}

function renderWorkspace({
  preserveCutterDraft = false,
  preserveAssetDraft = false,
  preserveRoomDraft = false,
  preserveRoomCanvas = false,
  preserveTaskContext = false,
  preserveBackupContext = false,
} = {}) {
  const roomNavigationDom = captureRoomNavigationDom();
  if (activeAssemblyEditor?.getState().gesture || activeEmbeddedAssetEditor?.getState().gesture) { assemblyDeferredRender = true; return; }
  if (activeAssetEditor?.getState().gesture) { assetEditorDeferredRender = true; return; }
  if (cutterDrag) {
    state.cutterDeferredRender = true;
    return;
  }
  if (libraryHasEditor()) delete elements['workspace-content'].dataset.libraryRoute;
  captureCutterScroll();
  const retainedCutterMain = state.workspace === 'sources' && state.cutter?.view === 'edit' ? elements['workspace-content'].querySelector('[data-cutter-main]') : null;
  const cutterFocusKey = state.cutter ? cutterControlKey(document.activeElement) : null;
  document.body.dataset.cutterOpen = String(state.workspace === 'sources' && Boolean(state.cutter));
  if (preserveAssetDraft) captureAssetDomState();
  if (preserveRoomDraft && state.workspace === 'rooms' && state.roomUi.view !== 'preview'
      && state.roomUi.dockPanel === 'tool' && state.roomUi.activeTool === 'PROP') {
    // The first Prop dock selects its default proposal. Resolve it before the
    // UI context is captured, so rendering cannot invalidate scroll restoration.
    const { variant } = currentRoomVariant();
    if (variant) resolveRoomProposalSelection(variant, currentRoomLibrary().proposals);
  }
  if (preserveRoomDraft) captureRoomDomState();
  if (preserveTaskContext) captureTaskDomState();
  if (preserveBackupContext) captureBackupDomState();
  const retainedRoomCanvas = preserveRoomCanvas && state.workspace === 'rooms'
    ? elements['workspace-content'].querySelector('.room-canvas-panel') : null;
  if (preserveCutterDraft) captureCutterDomDraft();
  else state.cutterDomDraft = null;
  for (const link of elements['workspace-nav'].querySelectorAll('a')) {
    link.classList.toggle('active', link.dataset.workspace === state.workspace);
  }
  const title = {
    overview: 'Project overview', sources: 'Sources & creation details', assets: 'Visual asset library',
    rooms: 'Room & hallway designer', tasks: 'Agent tasks', levels: 'Level composer', activity: 'Activity history',
    backups: 'Workspace backup safety',
  }[state.workspace] || 'Project overview';
  elements['workspace-eyebrow'].textContent = title;
  renderWorkspaceHeader();
  document.body.dataset.libraryWorkspace = String(['assets', 'activity'].includes(state.workspace) && !libraryHasEditor());
  document.body.dataset.sourcesWorkspace = String(state.workspace === 'sources' && !state.cutter);
  document.body.dataset.roomsWorkspace = String(state.workspace === 'rooms');
  const selectedSourceFile = sourceIntakeFormCache?.querySelector('[data-source-file]');
  if (state.workspace === 'sources' && sourceIntakeFormCache?.isConnected
      && (state.sourceFileChooserActive || selectedSourceFile?.files?.length > 0)) {
    return;
  }
  if (state.workspace === 'backups') {
    elements['workspace-content'].replaceChildren(renderBackups());
    elements['workspace-content'].dataset.renderedProjectId = state.project?.projectId ?? '';
    elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
    if (preserveBackupContext) restoreBackupDomState();
    return;
  }
  if (!state.project) {
    elements['workspace-content'].replaceChildren(
      emptyState('No local Studio project', 'Choose “Create / load demo” to exercise the real command API.'),
    );
    elements['workspace-content'].dataset.renderedProjectId = '';
    elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
    return;
  }
  document.body.dataset.assetEditorOpen = String(state.workspace === 'assets' && Boolean(activeAssetEditor || activeEmbeddedAssetEditor));
  document.body.dataset.assemblyEditorOpen = String(state.workspace === 'assets' && Boolean(activeAssemblyEditor));
  document.body.dataset.animationEditorOpen = String(Boolean(activeAnimationEditor));
  if (activeAnimationEditor) {
    const editor = activeAnimationEditor, mounted = activeAnimationCut ?? editor;
    editor.reconcileContext(animationCurrentContext(editor));
    if (activeAnimationCut && !activeAnimationCut.getState().gesture) activeAnimationCut.reconcileContext({ projectId: state.project.projectId, projectRevision: state.project.revision });
    if (!mounted.element.isConnected) { elements['workspace-content'].replaceChildren(mounted.element); mounted.afterMount(); }
    elements['workspace-content'].dataset.renderedProjectId = state.project.projectId;
    elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
    return;
  }
  if (state.workspace === 'assets' && activeAssemblyEditor) {
    const editor = activeAssemblyEditor, mounted = activeEmbeddedAssetEditor ?? editor;
    editor.reconcileContext(assemblyCurrentContext(editor));
    if (activeEmbeddedAssetEditor) activeEmbeddedAssetEditor.reconcileContext(assemblyCurrentContext(editor));
    if (!mounted.element.isConnected) { elements['workspace-content'].replaceChildren(mounted.element); mounted.afterMount(); }
    elements['workspace-content'].dataset.renderedProjectId = state.project.projectId;
    elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
    return;
  }
  if (state.workspace === 'assets' && activeAssetEditor) {
    const editor = activeAssetEditor;
    editor.reconcileContext(assetEditorCurrentContext(editor));
    if (!editor.element.isConnected) { elements['workspace-content'].replaceChildren(editor.element); editor.afterMount(); }
    elements['workspace-content'].dataset.renderedProjectId = state.project.projectId;
    elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
    return;
  }
  const snapshot = state.project.snapshot;
  if (state.workspace === 'assets') librarySetProject(libraryUi, state.project.projectId);
  let content;
  if (state.workspace === 'overview') content = renderOverview(snapshot);
  else if (state.workspace === 'sources') content = renderSources(snapshot.sources);
  else if (state.workspace === 'assets') content = snapshot.assetLibrary || snapshot.assemblyLibrary || snapshot.clipLibrary || assemblySupported() || currentProjectSlices(snapshot).length > 0
    ? renderAssetLibrary(snapshot)
    : renderCollection(snapshot.assets, 'assets');
  else if (state.workspace === 'rooms') content = renderRooms(snapshot);
  else if (state.workspace === 'tasks') content = renderTasks();
  else if (state.workspace === 'levels') content = renderCollection(snapshot.levels, 'levels');
  else content = renderActivityWorkspace();
  if (state.workspace === 'tasks' && sharedReviewSupported() && !state.cutter) {
    const pending = libraryAllGroups().filter(group => group.pending && (state.taskUi.view !== 'detail' || group.taskId === state.taskUi.selectedTaskId));
    if (pending.length) {
      const entries = document.createElement('section'); entries.className = 'review-entry-links';
      const heading = document.createElement('h3'); heading.textContent = 'Submitted content changes'; entries.append(heading);
      for (const group of pending) {
        const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
        button.dataset.libraryAction = 'review'; button.dataset.libraryKind = group.contentKind; button.dataset.libraryProposalId = group.proposalId; button.dataset.libraryProposalVersion = String(group.proposalVersion);
        button.textContent = `${group.title} · ${group.changeCount} changes →`; entries.append(button);
      }
      const wrapped = document.createDocumentFragment(); wrapped.append(entries, content); content = wrapped;
    }
  }
  queueMicrotask(libraryCollectPreviewUrls);
  if (state.workspace === 'assets') elements['workspace-content'].dataset.libraryRoute = libraryRouteIdentity();
  else delete elements['workspace-content'].dataset.libraryRoute;
  if (retainedRoomCanvas) {
    const replacementCanvas = content.querySelector?.('.room-canvas-panel');
    if (replacementCanvas) {
      const retainedBoard = retainedRoomCanvas.querySelector('[data-room-board]');
      const replacementBoard = replacementCanvas.querySelector('[data-room-board]');
      if (retainedBoard) for (const mode of ['shapeEditing', 'assetPlacementEditing', 'eraseEditing', 'pendingPlacementRecovery']) {
        if (replacementBoard?.dataset[mode] === 'true') retainedBoard.dataset[mode] = 'true';
        else delete retainedBoard.dataset[mode];
      }
      const retainedHint = retainedRoomCanvas.querySelector('.room-canvas-hint');
      const replacementHint = replacementCanvas.querySelector('.room-canvas-hint');
      if (retainedHint && replacementHint) retainedHint.textContent = replacementHint.textContent;
      replacementCanvas.replaceWith(retainedRoomCanvas);
      if (retainedBoard) roomSurfaceTools.decorate(retainedBoard);
    }
  }
  const replacementCutterMain = content.querySelector?.('[data-cutter-main]');
  if (retainedCutterMain && replacementCutterMain?.dataset.cutterMain === retainedCutterMain.dataset.cutterMain) replacementCutterMain.replaceWith(retainedCutterMain);
  elements['workspace-content'].replaceChildren(content);
  syncCurrentCutterCanvas();
  elements['workspace-content'].dataset.renderedProjectId = state.project.projectId;
  elements['workspace-content'].dataset.renderedWorkspace = state.workspace;
  if (state.workspace === 'rooms') elements['workspace-content'].dataset.roomsRoute = roomNavigationKey();
  else delete elements['workspace-content'].dataset.roomsRoute;
  restoreCutterScroll();
  if (preserveCutterDraft) restoreCutterDomDraft();
  else if (cutterFocusKey && state.cutter) { const controls = elements['workspace-content'].querySelectorAll('input,select,button,[data-cutter-move],[data-cutter-resize]'); [...controls].find(control => cutterControlKey(control) === cutterFocusKey)?.focus({ preventScroll: true }); }
  if (preserveAssetDraft) restoreAssetDomState();
  if (preserveRoomDraft) restoreRoomDomState();
  if (preserveTaskContext) restoreTaskDomState();
  if (preserveBackupContext) restoreBackupDomState();
  if (state.cutter?.restoreViewContext && state.workspace === 'sources') {
    const cutter = state.cutter; const saved = cutter.restoreViewContext;
    const view = cutter.view; const generation = cutter.viewGeneration;
    cutter.restoreViewContext = null;
    requestAnimationFrame(() => {
      if (state.cutter !== cutter || state.workspace !== 'sources' || cutter.view !== view || cutter.viewGeneration !== generation) return;
      const controls = elements['workspace-content'].querySelectorAll('input,select,button,[data-cutter-move],[data-cutter-resize]');
      [...controls].find(control => cutterControlKey(control) === saved.focus)?.focus({ preventScroll: true });
      window.scrollTo(saved.x, saved.y);
    });
  }
  if (state.workspace === 'rooms' && state.roomUi.zoom === 'fit') requestAnimationFrame(applyRoomCanvasFit);
  restoreRoomNavigationDom(roomNavigationDom);
}

function applyRoomCanvasFit() {
  if (state.workspace !== 'rooms' || state.roomUi.zoom !== 'fit') return;
  const scroll = elements['workspace-content'].querySelector('.room-canvas-scroll');
  const board = scroll?.querySelector('[data-room-board]'); if (!scroll || !board) return;
  const width = Number(board.style.getPropertyValue('--room-width'));
  const height = Number(board.style.getPropertyValue('--room-height'));
  const computed = getComputedStyle(scroll);
  const horizontalPadding = parseFloat(computed.paddingLeft) + parseFloat(computed.paddingRight);
  const verticalPadding = parseFloat(computed.paddingTop) + parseFloat(computed.paddingBottom);
  const verticalBorder = parseFloat(computed.borderTopWidth) + parseFloat(computed.borderBottomWidth);
  const availableWidth = Math.max(1, scroll.clientWidth - horizontalPadding);
  const declaredMaxHeight = parseFloat(computed.maxHeight);
  const availableHeight = Math.max(1, Number.isFinite(declaredMaxHeight)
    ? declaredMaxHeight - (computed.boxSizing === 'border-box' ? verticalBorder + verticalPadding : 0)
    : window.innerHeight * .68);
  const cell = Math.max(2, Math.min(380, Math.floor(Math.min(availableWidth / width, availableHeight / height))));
  board.style.setProperty('--room-cell', `${cell}px`);
  const output = elements['workspace-content'].querySelector('[data-room-zoom-value]');
  if (output) { output.value = `Fit · ${Math.round(cell / 38 * 100)}%`; output.textContent = output.value; }
}

function renderProject({
  preserveWorkspace = false,
  preserveCutterDraft = false,
  preserveAssetDraft = preserveCutterDraft && state.workspace === 'assets',
  preserveRoomDraft = preserveCutterDraft && state.workspace === 'rooms',
  preserveTaskContext = preserveCutterDraft && state.workspace === 'tasks' && state.taskUi.view === 'detail',
} = {}) {
  if (activeAssetEditor?.getState().gesture) { assetEditorDeferredRender = true; return; }
  renderWorkspaceHeader();
  if (!preserveWorkspace) renderWorkspace({ preserveCutterDraft, preserveAssetDraft, preserveRoomDraft, preserveTaskContext });
  renderAgentAccess();
}

async function publishVisualEvidence() {
  if (!visualFixture) return;
  const root = document.documentElement;
  root.dataset.visualEvidenceReady = 'false';
  root.dataset.visualProjectId = state.project?.projectId ?? 'none';
  root.dataset.visualRevision = String(state.project?.revision ?? -1);
  root.dataset.visualActivityCount = String(state.activity.length);
  root.dataset.visualConnectionState = elements['connection-label'].textContent ?? 'Unknown';
  if (!state.project || elements['connection-label'].textContent !== 'Live') return;
  const pendingImages = [...document.querySelectorAll('.asset-preview.ready img')];
  await Promise.all(pendingImages.map((image) => {
    if (image.complete) return Promise.resolve();
    return new Promise((resolveImage) => {
      const timeout = setTimeout(resolveImage, 2_000);
      const settle = () => {
        clearTimeout(timeout);
        resolveImage();
      };
      image.addEventListener('load', settle, { once: true });
      image.addEventListener('error', settle, { once: true });
    });
  }));
  await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));

  const loadedImages = [...document.querySelectorAll('.asset-preview.ready img')]
    .filter((image) => image.complete && image.naturalWidth > 0);
  const processingFallbacks = document.querySelectorAll(
    '.asset-preview.fallback[data-preview-state="PROCESSING"]',
  );
  root.dataset.visualWorkspace = state.workspace;
  root.dataset.horizontalOverflow = String(
    root.scrollWidth > root.clientWidth || document.body.scrollWidth > document.body.clientWidth,
  );
  root.dataset.agentPanelOpen = String(
    !elements['agent-access-panel'].hidden
      && elements['agent-access-state'].getAttribute('aria-expanded') === 'true',
  );
  root.dataset.assetCardCount = String(document.querySelectorAll('.asset-card').length);
  root.dataset.readyImageCount = String(loadedImages.length);
  root.dataset.processingFallbackCount = String(processingFallbacks.length);
  root.dataset.roomPlacementCount = String(document.querySelectorAll('.room-placement').length);
  root.dataset.roomFindingCount = String(document.querySelectorAll('.room-findings .asset-findings > li:not(.clear)').length);
  root.dataset.roomCanvasReady = String(Boolean(document.querySelector('[data-room-board]')));
  root.dataset.visualErrorCount = String(visualEvidenceErrors.length);
  root.dataset.agentPolicyMode = state.agentAccess?.mode ?? 'none';
  root.dataset.agentPolicyState = state.agentAccess?.state ?? 'none';
  root.dataset.visualEvidenceReady = 'true';
}

function resetAssetUiProjectContext() {
  state.assetUi.selectedProposalId = null;
  state.assetUi.selectedAssetId = null;
  state.assetUi.decisionDrafts = {};
  state.assetUi.decisionContext = null;
  state.assetUi.dirty = false;
  state.assetUi.conflict = null;
  state.assetUi.domState = null;
}

function resetRoomUiProjectContext() {
  cancelRoomPinnedAssets();
  cancelRoomPreviewLoad();
  state.roomUi.view = 'editor';
  state.roomUi.editorDomState = null;
  state.roomUi.previewRequestId = 0;
  state.roomUi.previewSelectedEntityId = null;
  state.roomUi.activeTool = 'SELECT';
  state.roomUi.dockPanel = 'properties';
  state.roomUi.lastShapeEdit = null;
  state.roomUi.shapeDraft = null;
  state.roomUi.shapeConflict = null;
  state.roomUi.selectedRoomVariantId = null;
  state.roomUi.selectedPlacementId = null;
  state.roomUi.selectedConnectorId = null;
  state.roomUi.selectedFinding = null;
  clearRoomPaletteAsset();
  state.roomUi.previewAssetId = null;
  state.roomUi.selectedProposalId = null;
  state.roomUi.paletteSearch = '';
  state.roomUi.zoom = 'fit';
  state.roomUi.zoomPercent = 100;
  state.roomUi.canvasPan = null;
  state.roomUi.placementRotation = 0;
  state.roomUi.placementHover = null;
  state.roomUi.placementGesture = null;
  clearPendingRoomPlacementAdd();
  state.roomUi.suppressCanvasClick = false;
  state.roomUi.layers = { STRUCTURAL_SURFACE: true, SET_DRESSING: true, CONNECTORS: true };
  state.roomUi.decisionDrafts = {};
  state.roomUi.decisionContext = null;
  state.roomUi.dirty = false;
  state.roomUi.conflict = null;
  state.roomUi.domState = null;
}

function reconcileRoomUi(project) {
  const library = currentRoomLibrary(project.snapshot);
  if (!library.variants.some(({ roomVariantId }) => roomVariantId === state.roomUi.selectedRoomVariantId)) {
    state.roomUi.selectedRoomVariantId = library.variants[0]?.roomVariantId ?? null;
    state.roomUi.selectedPlacementId = null;
    state.roomUi.selectedConnectorId = null;
    state.roomUi.selectedFinding = null;
  }
  const { variant } = currentRoomVariant(project.snapshot);
  const previewBinding = variant ? roomPreviewBinding(variant) : null;
  if (state.roomUi.preview.bindingKey !== null && state.roomUi.preview.bindingKey !== previewBinding?.key) {
    cancelRoomPreviewLoad();
    state.roomUi.previewSelectedEntityId = null;
  }
  const selectedFinding = state.roomUi.selectedFinding;
  if (selectedFinding && (selectedFinding.projectId !== project.projectId
      || selectedFinding.roomVariantId !== variant?.roomVariantId
      || selectedFinding.roomVersion !== variant?.version
      || !variant?.findings?.some(({ findingId }) => findingId === selectedFinding.findingId))) {
    state.roomUi.selectedFinding = null;
  }
  const pendingAdd = state.roomUi.pendingPlacementAdd;
  if (pendingAdd) {
    const committed = variant?.placements.find(({ placementId }) => placementId === pendingAdd.placementId);
    const advancedAuthorityContext = pendingAdd.projectId === project.projectId
      && pendingAdd.roomVariantId === variant?.roomVariantId
      && project.revision > pendingAdd.projectRevision
      && variant.version > pendingAdd.roomVersion;
    const exactCommit = advancedAuthorityContext && committed
      && committed.assetId === pendingAdd.assetId
      && committed.assetVersion === pendingAdd.assetVersion
      && committed.metadataVersion === pendingAdd.metadataVersion
      && committed.layer === pendingAdd.layer
      && committed.anchor.x === pendingAdd.anchor.x
      && committed.anchor.y === pendingAdd.anchor.y
      && committed.rotation === pendingAdd.rotation;
    if (exactCommit) {
      clearPendingRoomPlacementAdd();
      state.roomUi.selectedPlacementId = null;
      state.roomUi.placementHover = null;
      showToast('The authoritative reload confirmed the original placement. No duplicate command was sent; the asset remains active.');
    } else if (pendingAdd.projectId !== project.projectId
        || pendingAdd.projectRevision !== project.revision
        || pendingAdd.roomVariantId !== variant?.roomVariantId
        || pendingAdd.roomVersion !== variant?.version) {
      clearPendingRoomPlacementAdd();
      clearRoomPaletteAsset();
      state.roomUi.placementHover = null;
      state.roomUi.placementRotation = 0;
      showToast('ROOM_CONTEXT_CHANGED: The unresolved placement was not found after the room changed. Prepare a fresh explicit placement.');
    }
  }
  const gesture = state.roomUi.placementGesture;
  if (gesture && (gesture.projectId !== project.projectId
      || gesture.projectRevision !== project.revision
      || gesture.roomVariantId !== variant?.roomVariantId
      || gesture.roomVersion !== variant?.version)) {
    cancelRoomPlacementGesture({ suppressClick: true });
    state.roomUi.placementHover = null;
    showToast('ROOM_CONTEXT_CHANGED: Direct manipulation was cancelled because the authoritative room changed.');
  }
  if (state.roomUi.shapeDraft && (!variant
      || state.roomUi.shapeDraft.roomVariantId !== variant.roomVariantId
      || state.roomUi.shapeDraft.baseVersion !== variant.version)) {
    state.roomUi.shapeConflict = state.roomUi.shapeDraft.dirty
      ? 'The room changed while your shape draft was open. Your draft was retained but cannot be saved; reload it from the current room.' : null;
    if (!state.roomUi.shapeDraft.dirty) state.roomUi.shapeDraft = null;
  }
  if (state.roomUi.selectedPlacementId && !variant?.placements.some(({ placementId }) => placementId === state.roomUi.selectedPlacementId)) state.roomUi.selectedPlacementId = null;
  if (state.roomUi.selectedConnectorId && !variant?.connectors.some(({ connectorId }) => connectorId === state.roomUi.selectedConnectorId)) state.roomUi.selectedConnectorId = null;
  if (state.roomUi.selectedPaletteAssetId && !exactSelectedRoomPaletteAsset(project.snapshot)) clearRoomPaletteAsset();
  if (state.roomUi.previewAssetId && !currentAssetLibrary(project.snapshot).assets.some(({ assetId }) => assetId === state.roomUi.previewAssetId)) state.roomUi.previewAssetId = null;
  const proposal = library.proposals.find(({ proposalId }) => proposalId === state.roomUi.selectedProposalId);
  if (state.roomUi.dirty && state.roomUi.decisionContext && (!proposal || proposal.proposalVersion !== state.roomUi.decisionContext.proposalVersion || proposal.state !== 'PENDING')) {
    state.roomUi.conflict = { proposalId: state.roomUi.decisionContext.proposalId, message: 'The authoritative room proposal changed. Your local draft was retained but cannot be submitted.' };
  } else if (!state.roomUi.dirty) state.roomUi.conflict = null;
}

function reconcileAssetUi(project, previousContext) {
  const library = currentAssetLibrary(project.snapshot);
  if (state.assetUi.selectedAssetId
      && !library.assets.some(({ assetId }) => assetId === state.assetUi.selectedAssetId)) {
    state.assetUi.selectedAssetId = library.assets[0]?.assetId ?? null;
  }
  const selected = library.proposals.find(({ proposalId }) => proposalId === state.assetUi.selectedProposalId) ?? null;
  if (!previousContext || !state.assetUi.dirty) {
    state.assetUi.conflict = null;
    if (selected) {
      state.assetUi.decisionContext = {
        projectId: project.projectId,
        proposalId: selected.proposalId,
        proposalVersion: selected.proposalVersion,
      };
    }
    return;
  }
  if (!selected || selected.proposalVersion !== previousContext.proposalVersion
      || selected.state !== previousContext.state) {
    state.assetUi.conflict = {
      proposalId: previousContext.proposalId,
      message: selected
        ? `Proposal changed from ${previousContext.state} v${previousContext.proposalVersion} to ${selected.state} v${selected.proposalVersion}. Your local draft was retained but cannot be submitted.`
        : 'The selected proposal is no longer present. Your local draft was retained but cannot be submitted.',
    };
  }
}

async function loadProjects(preferredProjectId, { preserveWorkspaceIfUnchanged = false, signal = null, canApply = null } = {}) {
  if (roomMoveTools.hasPending()) return false;
  const owns = () => !signal?.aborted && (!canApply || canApply());
  if (!owns()) return false;
  if (state.uiMode === 'unknown') {
    const detected = await detectStudioUiMode();
    if (!owns()) return false;
    state.uiMode = detected.mode;
    if (detected.readOnly) {
      document.documentElement.dataset.studioMode = 'remote-read-only';
      const backupLink = elements['workspace-nav'].querySelector('[data-workspace="backups"]');
      if (backupLink) backupLink.hidden = true;
      if (state.workspace === 'backups') {
        state.workspace = 'overview';
        history.replaceState(null, '', '#overview');
      }
      const badge = document.createElement('span');
      badge.className = 'remote-read-only-badge';
      badge.textContent = 'Private remote · read only';
      badge.setAttribute('role', 'status');
      elements['project-select'].before(badge);
    }
  }
  if (state.uiMode === 'local') {
    const session = await api('/api/ui-session', { signal });
    if (!owns()) return false;
    state.agentAccessCsrf = session.csrfToken;
  } else {
    state.agentAccessCsrf = null;
  }
  const response = await api('/api/projects', { signal });
  // A foreground Move may have cancelled this passive refresh while its
  // summary read was pending. Never start a newer full load in that case.
  if (!owns()) return false;
  state.projects = response.projects;
  const prior = preferredProjectId || elements['project-select'].value;
  elements['project-select'].replaceChildren();
  if (!state.projects.length) {
    resetSourceIntakeForm();
    state.sourcesUi = createSourcesUiState();
    if (state.cutter?.dirty && !window.confirm('Leave the cutter and discard unsaved cut changes? Saved cuts stay available.')) return;
    cancelCutterJobPolling();
    resetCutterScroll();
    state.cutter = null; state.cutterJob = null; state.cutterJobEvents = [];
    resetAssetUiProjectContext();
    resetRoomUiProjectContext();
    taskSelectionGeneration += 1;
    state.tasks = []; state.tasksAvailability = 'UNAVAILABLE'; state.taskUi.view = 'list'; state.taskUi.selectedTaskId = null;
    cancelTaskAdoptionLoad({ clearState: true });
    state.taskDomState = null;
    const option = document.createElement('option'); option.textContent = 'No projects'; option.value = '';
    elements['project-select'].append(option); state.project = null; state.activity = [];
    state.agentAccess = null; state.assemblyAuthoringSupport = 'UNAVAILABLE'; state.clipAuthoringSupport = 'UNAVAILABLE'; state.reviewAuthoringSupport = 'UNAVAILABLE'; setAgentAccessPanel(false);
    renderProject({
      preserveWorkspace: preserveWorkspaceIfUnchanged
        && state.workspace === 'backups'
        && elements['workspace-content'].dataset.renderedWorkspace === 'backups',
    });
    return;
  }
  for (const project of state.projects) {
    const option = document.createElement('option'); option.value = project.projectId;
    option.textContent = `${project.name} · r${project.revision}`;
    elements['project-select'].append(option);
  }
  elements['project-select'].value = state.projects.some((item) => item.projectId === prior) ? prior : state.projects[0].projectId;
  await loadProject(elements['project-select'].value, { preserveWorkspaceIfUnchanged, signal, canApply });
}

let projectLoadGeneration = 0;
async function loadProject(projectId, { preserveWorkspaceIfUnchanged = false, signal = null, canApply = null } = {}) {
  if (roomMoveTools.hasPending()) return false;
  if (!projectId || signal?.aborted || (canApply && !canApply())) return false;
  if (state.project?.projectId && state.project.projectId !== projectId && !mayLeaveRoomNavigation(() => {
    elements['project-select'].value = projectId; void loadProject(projectId);
  })) {
    elements['project-select'].value = state.project.projectId; return false;
  }
  if (state.project?.projectId && state.project.projectId !== projectId) {
    const unsent = [...new Set(sharedReviewControllers.values())].some(controller => {
      const review = controller.getState(); return review.projectId === state.project.projectId && review.feedback?.editing
        && (review.feedback.draftSummary.trim() || Object.values(review.feedback.draftItemComments).some(text => text.trim()));
    });
    if (unsent && !window.confirm('Switch projects and discard unsent Review feedback? Saved feedback and decisions stay available.')) { elements['project-select'].value = state.project.projectId; return false; }
  }
  if (state.project?.projectId && state.project.projectId !== projectId && !mayAbandonAssetAuthoring()) {
    elements['project-select'].value = state.project.projectId; return false;
  }
  cancelTaskAdoptionLoad({ channel: 'passive' });
  const generation = ++projectLoadGeneration;
  const mayPreserveWorkspace = preserveWorkspaceIfUnchanged
    && state.project?.projectId === projectId
    && elements['workspace-content'].dataset.renderedProjectId === projectId
    && elements['workspace-content'].dataset.renderedWorkspace === state.workspace;
  const previousWorkspaceFingerprint = mayPreserveWorkspace ? workspaceRenderFingerprint() : null;
  const previousAssetContext = state.workspace === 'assets' && state.project?.projectId === projectId
    ? (() => {
      captureAssetDomState();
      const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === state.assetUi.selectedProposalId);
      return proposal ? {
        proposalId: proposal.proposalId,
        proposalVersion: proposal.proposalVersion,
        state: proposal.state,
      } : null;
    })()
    : null;
  if (state.project?.projectId && state.project.projectId !== projectId) {
    cancelTaskAdoptionLoad();
    state.showMcpLauncherConfig = false; state.activityUi = { eventId: null, context: null };
    cancelCutterJobPolling();
    resetCutterScroll();
    resetAssetUiProjectContext();
    resetRoomUiProjectContext();
    state.sourcesUi = createSourcesUiState();
    taskSelectionGeneration += 1;
    state.tasks = []; state.taskUi.view = 'list'; state.taskUi.selectedTaskId = null;
    state.taskAdoption = null;
    state.taskDomState = null;
  }
  if (state.cutter?.projectId && state.cutter.projectId !== projectId) {
    if (state.cutter?.dirty && !window.confirm('Leave the cutter and discard unsaved cut changes? Saved cuts stay available.')) return;
    cancelCutterJobPolling();
    resetCutterScroll();
    state.cutter = null; state.cutterJob = null; state.cutterJobEvents = [];
  }
  const [project, activity, agentAccess, sourceIntakes, taskList] = await Promise.all([
    api(`/api/projects/${encodeURIComponent(projectId)}`, { signal }),
    api(`/api/projects/${encodeURIComponent(projectId)}/activity${state.uiMode === 'remote' ? '' : '?presentation=true'}`, { signal }),
    state.uiMode === 'remote'
      ? Promise.resolve(remoteReadOnlyAgentAccess(projectId))
      : api(`/api/projects/${encodeURIComponent(projectId)}/agent-access`, { signal }),
    api(`/api/projects/${encodeURIComponent(projectId)}/source-intakes`, { signal }),
    api(`/api/projects/${encodeURIComponent(projectId)}/tasks`, { signal })
      .then((value) => ({ available: true, tasks: value.tasks ?? [] }))
      .catch((error) => { if (signal?.aborted) throw error; return { available: false, tasks: [] }; }),
  ]);
  if (signal?.aborted || (canApply && !canApply()) || generation !== projectLoadGeneration || elements['project-select'].value !== projectId) return false;
  const selectedTaskId = state.workspace === 'tasks'
    && state.taskUi.view === 'detail'
    && taskList.available
    && taskList.tasks.some((task) => task.taskId === state.taskUi.selectedTaskId)
    ? state.taskUi.selectedTaskId
    : null;
  const taskSelectionOwner = {
    generation: taskSelectionGeneration,
    projectId,
    taskId: selectedTaskId,
  };
  const taskDetails = await Promise.all(taskList.tasks.map((task) => (
    api(`/api/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(task.taskId)}`, { signal })
  )));
  if (signal?.aborted || (canApply && !canApply()) || generation !== projectLoadGeneration || elements['project-select'].value !== projectId) return false;
  const selectedTaskDetails = taskDetails.find(({ task }) => task.taskId === selectedTaskId);
  const selectedAdoption = selectedTaskId && taskMayLoadProcessingAdoption(selectedTaskDetails)
    ? await requestTaskAdoptionProjection(projectId, selectedTaskId, { signal })
    : null;
  if (signal?.aborted || (canApply && !canApply()) || generation !== projectLoadGeneration || elements['project-select'].value !== projectId) return false;
  if (state.project?.projectId !== projectId) {
    libraryClearReads(); librarySetProject(libraryUi, projectId);
    state.sourceDraft = null;
    state.resumingIntakeId = null;
    state.sourcesUi = createSourcesUiState();
    resetSourceIntakeForm();
  }
  if (state.project?.projectId === projectId && (project.revision < state.project.revision || roomSurfaceTools.isBusy())) return false;
  state.project = project;
  if (state.roomNavigation.projectId !== project.projectId) state.roomNavigation = createRoomNavigationState(project.projectId);
  const selectedProjectOption = [...elements['project-select'].options].find(option => option.value === projectId);
  if (selectedProjectOption) selectedProjectOption.textContent = `${project.snapshot.project.name} · r${project.revision}`;
  state.activity = Array.isArray(activity?.events) ? activity.events : [];
  reconcileAssetUi(project, previousAssetContext);
  reconcileRoomUi(project);
  if (state.cutter) {
    const sourceExists = project.snapshot.sources.some((source) => source.id === state.cutter.sourceId);
    if (!sourceExists) {
      cancelCutterJobPolling();
      resetCutterScroll();
      state.cutter = null; state.cutterJob = null; state.cutterJobEvents = [];
    }
    else {
      const atlas = (project.snapshot.atlases ?? []).find((candidate) => (
        candidate.id === state.cutter.atlasId && candidate.sourceId === state.cutter.sourceId
      ));
      if (atlas && !state.cutter.dirty && atlas.definitionVersion !== state.cutter.syncedVersion) {
        state.cutter.rectangles = structuredClone(atlas.rectangles);
        state.cutter.name = atlas.name;
        state.cutter.syncedVersion = atlas.definitionVersion;
        state.cutter.savedDefinition = structuredClone({ sourceId: atlas.sourceId, name: atlas.name, rectangles: atlas.rectangles });
      }
      if (!atlas?.latestPreviewJobId) {
        cancelCutterJobPolling();
        state.cutterJob = null; state.cutterJobEvents = [];
      } else if (state.cutterJob?.jobId !== atlas.latestPreviewJobId) {
        cancelCutterJobPolling();
        state.cutterJob = null; state.cutterJobEvents = [];
        void loadCutterJob(atlas.latestPreviewJobId);
      } else if (['QUEUED', 'RUNNING'].includes(state.cutterJob?.state)
          || state.cutterJobEvents.at(-1)?.state !== state.cutterJob?.state) {
        void loadCutterJob(atlas.latestPreviewJobId);
      }
    }
  }
  state.agentAccess = agentAccess.effectivePolicy; state.agentAccessCsrf = agentAccess.csrfToken;
  state.hostBindingSupport = agentAccess.hostBindingSupport;
  state.assemblyAuthoringSupport = agentAccess.assemblyAuthoringSupport ?? 'UNAVAILABLE';
  state.clipAuthoringSupport = agentAccess.clipAuthoringSupport ?? 'UNAVAILABLE';
  state.reviewAuthoringSupport = agentAccess.reviewAuthoringSupport ?? 'UNAVAILABLE';
  state.hostBindings = agentAccess.hostBindings;
  state.pendingHosts = agentAccess.pendingHosts;
  state.mcpLauncherConfig = agentAccess.mcpLauncherConfig;
  state.sourceIntakes = sourceIntakes.intakes;
  state.tasks = taskDetails;
  state.tasksAvailability = taskList.available ? 'AVAILABLE' : 'UNAVAILABLE';
  reconcileTaskUiAfterRefresh();
  const selectionOwned = processingAdoptionSelectionOwned(taskSelectionOwner, {
    generation: taskSelectionGeneration,
    projectId,
    taskId: state.workspace === 'tasks' && state.taskUi.view === 'detail'
      ? state.taskUi.selectedTaskId
      : null,
  });
  if (selectionOwned) {
    state.taskAdoption = selectedAdoption
      && selectedAdoption.taskId === selectedTaskId
      && selectedAdoption.projectId === projectId
      ? selectedAdoption
      : null;
  }
  if (state.resumingIntakeId && !state.sourceIntakes.some((intake) => intake.intakeId === state.resumingIntakeId && intake.state === 'STAGED')) {
    state.resumingIntakeId = null;
  }
  const preserveWorkspace = (mayPreserveWorkspace && hasLiveTaskComposer())
    || (mayPreserveWorkspace && previousWorkspaceFingerprint === workspaceRenderFingerprint());
  renderProject({
    preserveWorkspace,
    preserveCutterDraft: preserveWorkspaceIfUnchanged,
    preserveTaskContext: mayPreserveWorkspace && state.workspace === 'tasks' && state.taskUi.view === 'detail',
  });
  return true;
}

async function requestAgentAccess(mode, {
  confirmBroaderAccess = false,
  idempotencyKey = crypto.randomUUID(),
} = {}) {
  if (!state.project || !state.agentAccessCsrf) return;
  const previous = state.agentAccess;
  const request = { mode, confirmBroaderAccess, idempotencyKey };
  state.agentAccess = { ...previous, requestedMode: mode, state: 'REQUESTING' };
  renderAgentAccess();
  try {
    const response = await api(`/api/projects/${encodeURIComponent(state.project.projectId)}/agent-access`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify(request),
    });
    state.agentAccess = response.effectivePolicy;
    state.agentAccessCsrf = response.csrfToken;
    state.hostBindingSupport = response.hostBindingSupport;
    state.assemblyAuthoringSupport = response.assemblyAuthoringSupport ?? 'UNAVAILABLE';
    state.clipAuthoringSupport = response.clipAuthoringSupport ?? 'UNAVAILABLE';
    state.reviewAuthoringSupport = response.reviewAuthoringSupport ?? 'UNAVAILABLE';
    state.hostBindings = response.hostBindings;
    state.pendingHosts = response.pendingHosts;
    state.pendingAgentAccess = null;
    if (response.changed) await loadProject(state.project.projectId);
    else renderAgentAccess();
    if (mode === 'custom' || state.agentAccess.state === 'DENIED' || state.agentAccess.warnings?.length) {
      setAgentAccessPanel(true);
    }
    showToast(response.idempotentReplay
      ? 'The original Agent access result was returned without another grant change.'
      : `Effective agent access: ${accessStateLabels[state.agentAccess.state] ?? state.agentAccess.state}.`);
  } catch (error) {
    const retryable = !error.code || error.code === 'INTERNAL_ERROR';
    state.pendingAgentAccess = retryable ? request : null;
    state.agentAccess = {
      ...(previous ?? { mode: 'off', scopes: [], warnings: [] }),
      requestedMode: mode,
      state: retryable ? 'SERVICE_UNAVAILABLE' : 'DENIED',
      warnings: [{ severity: 'warning', message: `${error.code || 'ERROR'}: ${error.message}` }],
    };
    renderAgentAccess(); setAgentAccessPanel(true);
  }
}

let passiveProjectRefresh = null;
let manualProjectRefreshActive = false;
function cancelPassiveProjectRefresh() {
  const pending = passiveProjectRefresh;
  passiveProjectRefresh = null;
  pending?.controller.abort();
}

async function refresh({ quiet = false, passive = false, background = false } = {}) {
  if (roomMoveTools.hasPending()) { if (!background && !quiet) showToast('Save or discard all Room changes before refreshing.'); return; }
  if (roomSurfaceTools.isLocked() || roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isSelecting()) return;
  if (state.refreshing || state.cutterPending || state.sourceMutationPending || state.assetMutationPending
      || state.roomMutationPending || state.taskMutationPending || state.backupMutationPending) return;
  state.refreshing = true; elements['refresh-button'].disabled = true;
  // `passive` preserves the current view and is also used by the explicit
  // Refresh button. Only the timer's background work may be superseded.
  const passiveRequest = background ? { controller: new AbortController() } : null;
  manualProjectRefreshActive = !background;
  if (passiveRequest) passiveProjectRefresh = passiveRequest;
  const canApply = passiveRequest
    ? () => passiveProjectRefresh === passiveRequest && !passiveRequest.controller.signal.aborted
    : null;
  try {
    await loadProjects(state.project?.projectId, { preserveWorkspaceIfUnchanged: passive,
      signal: passiveRequest?.controller.signal ?? null, canApply });
    if (canApply && !canApply()) return;
    if (state.workspace === 'backups') {
      await loadBackupOverview({ preserveContext: passive });
    }
    elements['connection-dot'].classList.add('online'); elements['connection-label'].textContent = 'Live';
    if (!quiet) showToast('Project status refreshed.');
  } catch (error) {
    // Superseded polling is not a disconnected server or a failed grant read.
    if (canApply && !canApply()) return;
    elements['connection-dot'].classList.remove('online'); elements['connection-label'].textContent = 'Offline';
    state.agentAccess = {
      ...(state.agentAccess ?? { mode: 'off', scopes: [], warnings: [] }),
      state: 'SERVICE_UNAVAILABLE',
      warnings: [{ severity: 'warning', message: 'The local service is unavailable; header selection grants nothing.' }],
    };
    renderAgentAccess();
    if (!quiet) showToast(`${error.code || 'ERROR'}: ${error.message}`);
  } finally {
    if (passiveRequest && passiveProjectRefresh === passiveRequest) passiveProjectRefresh = null;
    manualProjectRefreshActive = false;
    state.refreshing = false; updateMutationControls();
  }
}

async function executeBackupOperation(kind, backupId = null) {
  if (!state.agentAccessCsrf || state.backupMutationPending) return;
  const destinationId = kind === 'CREATE'
    ? state.backupUi.createDestinationId
    : kind === 'RESTORE_AS_COPY' ? state.backupUi.restoreDestinationId : null;
  const idempotencyKey = backupOperationKey(kind, backupId, destinationId);
  const request = {
    schemaVersion: 1,
    kind,
    ...(destinationId ? { destinationId } : {}),
    ...(backupId ? { backupId } : {}),
    idempotencyKey,
  };
  setBackupMutationPending(true);
  try {
    const response = await api('/api/backups/operations', {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify(request),
    });
    const accepted = normalizeAcceptedBackupOperation(response, kind);
    if (accepted === null) {
      const error = new Error('The durable backup request response was invalid.');
      error.code = 'OPERATIONS_UNAVAILABLE';
      throw error;
    }
    clearBackupOperationKey(kind, backupId, destinationId);
    await loadBackupOverview({ preserveContext: true });
    showToast(accepted.status === 'QUEUED'
      ? 'Backup request saved. Waiting to start.'
      : accepted.status === 'RUNNING'
        ? 'The existing backup action is still running.'
        : 'The existing backup action result was recovered.');
  } catch (error) {
    await loadBackupOverview({ preserveContext: true }).catch(() => false);
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
  } finally {
    setBackupMutationPending(false);
  }
}

elements['workspace-content'].addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-backup-unlock-form]');
  if (!form) return;
  event.preventDefault();
  if (!state.agentAccessCsrf || state.backupMutationPending) return;
  const input = form.elements.bootstrapSecret;
  const serialized = JSON.stringify({ schemaVersion: 1, bootstrapSecret: input.value });
  input.value = '';
  const status = form.querySelector('[data-backup-unlock-status]');
  setBackupMutationPending(true);
  status.textContent = 'Unlocking local backup controls…';
  try {
    await api('/api/backups/operator-session', {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: serialized,
    });
    await loadBackupOverview();
    showToast('Backup controls unlocked for this local browser session.');
  } catch (error) {
    status.textContent = `${error.code || 'ERROR'}: ${error.message}`;
    showToast('Backup controls remain locked.');
  } finally {
    setBackupMutationPending(false);
  }
});

elements['workspace-content'].addEventListener('change', (event) => {
  const destination = event.target.closest('[data-backup-destination]');
  if (!destination) return;
  if (destination.dataset.backupDestination === 'create') {
    state.backupUi.createDestinationId = destination.value;
  } else if (destination.dataset.backupDestination === 'restore') {
    state.backupUi.restoreDestinationId = destination.value;
  }
});

elements['workspace-content'].addEventListener('focusin', (event) => {
  if (state.workspace !== 'rooms' || state.roomUi.view !== 'editor') return;
  if (event.target.closest?.('[data-room-view="preview"]')) {
    captureRoomDomState({ activeElement: event.relatedTarget, preserveActiveKey: true });
  }
});

elements['workspace-content'].addEventListener('click', (event) => {
  const selected = event.target.closest('[data-backup-select]');
  if (selected && !state.backupMutationPending) {
    state.backupUi.view = 'detail';
    state.backupUi.selectedBackupId = selected.dataset.backupSelect;
    renderWorkspace();
    elements['workspace-content'].querySelector('[data-backup-focus-key="back-to-backups"]')?.focus();
    return;
  }
  const back = event.target.closest('[data-backup-back]');
  if (back && !state.backupMutationPending) {
    const prior = state.backupUi.selectedBackupId;
    state.backupUi.view = 'list';
    state.backupUi.selectedBackupId = null;
    renderWorkspace();
    if (prior) elements['workspace-content']
      .querySelector(`[data-backup-focus-key="backup-${CSS.escape(prior)}"]`)?.focus();
    return;
  }
  const action = event.target.closest('[data-backup-operation-kind]');
  if (!action || action.disabled || action.dataset.backupAllowed === 'false') return;
  void executeBackupOperation(action.dataset.backupOperationKind, action.dataset.backupId ?? null);
});

elements['workspace-content'].addEventListener('input', (event) => {
  const filter = event.target.closest('[data-asset-filter="search"]');
  if (filter) {
    state.assetUi.search = filter.value;
    renderWorkspace({ preserveAssetDraft: true });
    return;
  }
  const reason = event.target.closest('[data-proposal-reason]');
  if (!reason) return;
  const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === reason.dataset.proposalId);
  const item = proposal?.items.find(({ itemId }) => itemId === reason.dataset.proposalReason);
  if (!proposal || !item || proposal.state !== 'PENDING') return;
  decisionDraft(proposal, item).reason = reason.value;
  state.assetUi.dirty = true;
  reason.closest('[data-proposal-item]')?.setAttribute('data-proposal-rejection-reason', reason.value);
});

elements['workspace-content'].addEventListener('change', (event) => {
  const filter = event.target.closest('[data-asset-filter]:not([data-asset-filter="search"])');
  if (filter) {
    state.assetUi[filter.dataset.assetFilter] = filter.value;
    renderWorkspace({ preserveAssetDraft: true });
    return;
  }
  const proposalSelect = event.target.closest('[data-proposal-select]');
  if (proposalSelect) {
    if (state.assetUi.dirty && !window.confirm('Discard the current unsaved decision draft and inspect another proposal?')) {
      renderWorkspace({ preserveAssetDraft: true });
      return;
    }
    state.assetUi.selectedProposalId = proposalSelect.value;
    state.assetUi.dirty = false; state.assetUi.conflict = null;
    const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === proposalSelect.value);
    state.assetUi.decisionContext = proposal ? {
      projectId: state.project.projectId,
      proposalId: proposal.proposalId,
      proposalVersion: proposal.proposalVersion,
    } : null;
    renderWorkspace({ preserveAssetDraft: true });
    return;
  }
  const disposition = event.target.closest('[data-proposal-disposition]');
  if (!disposition) return;
  const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === disposition.dataset.proposalId);
  const item = proposal?.items.find(({ itemId }) => itemId === disposition.dataset.proposalDisposition);
  if (!proposal || !item || proposal.state !== 'PENDING') return;
  const draft = decisionDraft(proposal, item); draft.disposition = disposition.value;
  if (disposition.value === 'ACCEPTED') draft.reason = '';
  state.assetUi.dirty = true;
  renderWorkspace({ preserveAssetDraft: true });
});

elements['workspace-content'].addEventListener('pointerdown', (event) => {
  if (state.workspace !== 'rooms' || event.button !== 1) return;
  const scroll = event.target.closest('.room-canvas-scroll'); if (!scroll) return;
  event.preventDefault();
  scroll.setPointerCapture?.(event.pointerId);
  scroll.dataset.panning = 'true';
  state.roomUi.canvasPan = {
    pointerId: event.pointerId, scroll,
    startX: event.clientX, startY: event.clientY,
    startLeft: scroll.scrollLeft, startTop: scroll.scrollTop,
  };
});

elements['workspace-content'].addEventListener('pointermove', (event) => {
  const pan = state.roomUi.canvasPan;
  if (!pan || pan.pointerId !== event.pointerId) return;
  event.preventDefault();
  pan.scroll.scrollLeft = pan.startLeft - (event.clientX - pan.startX);
  pan.scroll.scrollTop = pan.startTop - (event.clientY - pan.startY);
});

function finishRoomCanvasPan(event) {
  const pan = state.roomUi.canvasPan;
  if (!pan || pan.pointerId !== event.pointerId) return;
  if (pan.scroll.hasPointerCapture?.(event.pointerId)) pan.scroll.releasePointerCapture(event.pointerId);
  delete pan.scroll.dataset.panning;
  state.roomUi.canvasPan = null;
}

elements['workspace-content'].addEventListener('pointerup', finishRoomCanvasPan);
elements['workspace-content'].addEventListener('pointercancel', finishRoomCanvasPan);
elements['workspace-content'].addEventListener('lostpointercapture', finishRoomCanvasPan);
elements['workspace-content'].addEventListener('auxclick', (event) => {
  if (event.button === 1 && event.target.closest('.room-canvas-scroll')) event.preventDefault();
});

function roomCellFromPointer(board, event) {
  const { variant } = currentRoomVariant(); if (!variant || !board?.isConnected) return null;
  const rect = board.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.floor((event.clientX - rect.left) / (rect.width / variant.width));
  const y = Math.floor((event.clientY - rect.top) / (rect.height / variant.height));
  if (x < 0 || y < 0 || x >= variant.width || y >= variant.height) return null;
  return { x, y };
}

function cancelRoomPlacementGesture({ announce = false, suppressClick = false } = {}) {
  const gesture = state.roomUi.placementGesture; if (!gesture) return false;
  const target = gesture.target;
  state.roomUi.placementGesture = null;
  if (suppressClick) {
    state.roomUi.suppressCanvasClick = true;
    setTimeout(() => { state.roomUi.suppressCanvasClick = false; }, 250);
  }
  if (target?.hasPointerCapture?.(gesture.pointerId)) target.releasePointerCapture(gesture.pointerId);
  updateRoomPlacementGhostDom();
  if (announce) showToast('Direct manipulation cancelled. No room command was sent.');
  return true;
}

elements['workspace-content'].addEventListener('pointerdown', (event) => {
  if (state.workspace !== 'rooms' || event.button !== 0 || (state.roomMutationPending && !roomMoveTools.canInput())) return;
  const target = event.target.closest('.room-placement[data-room-control="placement-select"]');
  if (!target || !target.closest('[data-room-board]')) return;
  const variant = displayedRoomVariant();
  const placement = variant?.placements.find(({ placementId }) => placementId === target.dataset.placementId);
  if (!variant || variant.lifecycle !== 'DRAFT' || !placement || state.roomUi.activeTool !== 'SELECT' || !roomPinnedAssetsReady(variant)) return;
  const board = target.closest('[data-room-board]'); const pointerCell = roomCellFromPointer(board, event);
  if (!pointerCell) return;
  state.roomUi.selectedPlacementId = placement.placementId;
  state.roomUi.selectedConnectorId = null; state.roomUi.selectedFinding = null; clearRoomPaletteAsset(); state.roomUi.placementHover = null;
  for (const item of elements['workspace-content'].querySelectorAll('.room-findings [data-selected="true"]')) {
    item.dataset.selected = 'false'; item.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
  }
  for (const candidate of board.querySelectorAll('.room-placement[data-selected="true"]')) candidate.dataset.selected = 'false';
  target.dataset.selected = 'true'; target.focus({ preventScroll: true });
  state.roomUi.placementGesture = {
    ...roomManipulationContext(variant, placement), pointerId: event.pointerId, target, board,
    startClient: { x: event.clientX, y: event.clientY },
    grabOffset: { x: pointerCell.x - placement.anchor.x, y: pointerCell.y - placement.anchor.y },
    originalAnchor: { ...placement.anchor }, anchor: { ...placement.anchor }, rotation: placement.rotation, moved: false, outsideBoard: false,
  };
  target.setPointerCapture?.(event.pointerId); updateRoomPlacementGhostDom(); event.preventDefault();
});

elements['workspace-content'].addEventListener('pointermove', (event) => {
  if (state.workspace !== 'rooms') return;
  const gesture = state.roomUi.placementGesture;
  if (gesture && gesture.pointerId === event.pointerId) {
    const variant = displayedRoomVariant();
    const placement = variant?.placements.find(({ placementId }) => placementId === gesture.placementId);
    if (!roomManipulationContextMatches(gesture, variant, placement) || !gesture.board.isConnected) {
      cancelRoomPlacementGesture(); showToast('ROOM_CONTEXT_CHANGED: Direct manipulation was cancelled as stale.'); return;
    }
    const pointerCell = roomCellFromPointer(gesture.board, event);
    if (!pointerCell) {
      gesture.outsideBoard = true; gesture.moved = true; updateRoomPlacementGhostDom(); event.preventDefault(); return;
    }
    gesture.outsideBoard = false;
    const anchor = { x: pointerCell.x - gesture.grabOffset.x, y: pointerCell.y - gesture.grabOffset.y };
    const movedPixels = Math.hypot(event.clientX - gesture.startClient.x, event.clientY - gesture.startClient.y) >= 3;
    if (anchor.x === gesture.anchor.x && anchor.y === gesture.anchor.y && !movedPixels) return;
    gesture.anchor = anchor; gesture.moved ||= movedPixels || anchor.x !== gesture.originalAnchor.x || anchor.y !== gesture.originalAnchor.y;
    updateRoomPlacementGhostDom(); event.preventDefault(); return;
  }
  if (!state.roomUi.selectedPaletteAssetId || state.roomUi.pendingPlacementAdd) return;
  const board = event.target.closest('[data-room-board]'); if (!board) return;
  const anchor = roomCellFromPointer(board, event); if (!anchor) return;
  if (anchor.x === state.roomUi.placementHover?.x && anchor.y === state.roomUi.placementHover?.y) return;
  state.roomUi.placementHover = anchor; updateRoomPlacementGhostDom();
});

elements['workspace-content'].addEventListener('pointerout', (event) => {
  if (state.workspace !== 'rooms' || !state.roomUi.selectedPaletteAssetId
      || state.roomUi.placementGesture || state.roomUi.pendingPlacementAdd) return;
  const board = event.target.closest?.('[data-room-board]');
  if (!board || (event.relatedTarget instanceof Node && board.contains(event.relatedTarget))) return;
  state.roomUi.placementHover = null;
  updateRoomPlacementGhostDom();
});

elements['workspace-content'].addEventListener('focusin', (event) => {
  if (state.workspace !== 'rooms' || !state.roomUi.selectedPaletteAssetId
      || state.roomUi.placementGesture || state.roomUi.pendingPlacementAdd) return;
  const cell = event.target.closest('[data-room-control="cell"]'); if (!cell) return;
  state.roomUi.placementHover = { x: Number(cell.dataset.x), y: Number(cell.dataset.y) };
  updateRoomPlacementGhostDom();
});

elements['workspace-content'].addEventListener('pointerup', async (event) => {
  const gesture = state.roomUi.placementGesture;
  if (!gesture || gesture.pointerId !== event.pointerId) return;
  const variant = displayedRoomVariant();
  const placement = variant?.placements.find(({ placementId }) => placementId === gesture.placementId);
  const shouldMove = gesture.moved && !gesture.outsideBoard
    && (gesture.anchor.x !== gesture.originalAnchor.x || gesture.anchor.y !== gesture.originalAnchor.y);
  state.roomUi.placementGesture = null;
  if (gesture.target.hasPointerCapture?.(event.pointerId)) gesture.target.releasePointerCapture(event.pointerId);
  updateRoomPlacementGhostDom();
  if (gesture.moved) {
    state.roomUi.suppressCanvasClick = true; setTimeout(() => { state.roomUi.suppressCanvasClick = false; }, 250);
  }
  if (!shouldMove) return;
  if (!roomManipulationContextMatches(gesture, variant, placement)) {
    showToast('ROOM_CONTEXT_CHANGED: Direct manipulation was cancelled as stale.'); return;
  }
  await moveRoomPlacement(placement, gesture.anchor, gesture.rotation, gesture);
});

elements['workspace-content'].addEventListener('pointercancel', (event) => {
  if (state.roomUi.placementGesture?.pointerId === event.pointerId) cancelRoomPlacementGesture({ announce: true, suppressClick: true });
});
elements['workspace-content'].addEventListener('lostpointercapture', (event) => {
  if (state.roomUi.placementGesture?.pointerId === event.pointerId) cancelRoomPlacementGesture({ announce: true, suppressClick: true });
});

document.addEventListener('keydown', async (event) => {
  if (state.workspace !== 'rooms' || event.defaultPrevented || (state.roomMutationPending && !roomMoveTools.canInput())) return;
  if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (state.roomUi.activeTool === 'SURFACE' && ['r', 'R'].includes(event.key)) {
    event.preventDefault(); roomSurfaceTools.rotateBrush(); return;
  }
  if (event.key === 'Escape') {
    const cancelledGesture = cancelRoomPlacementGesture({ announce: true, suppressClick: true });
    const cancelledAsset = Boolean(state.roomUi.selectedPaletteAssetId) && !state.roomUi.pendingPlacementAdd;
    if (cancelledAsset) {
      clearRoomPaletteAsset(); state.roomUi.placementHover = null; state.roomUi.placementRotation = 0;
      renderWorkspace({ preserveRoomDraft: true }); showToast('Placement ghost cancelled. No room command was sent.');
    }
    if (state.roomUi.pendingPlacementAdd) showToast('This placement is not yet confirmed. Choose the same cell again to retry safely; Studio will not create a duplicate.');
    if (cancelledGesture || cancelledAsset) event.preventDefault();
    return;
  }
  const activeGesture = state.roomUi.placementGesture;
  if (activeGesture) {
    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      const variant = displayedRoomVariant();
      const placement = variant?.placements.find(({ placementId }) => placementId === activeGesture.placementId);
      const asset = placement ? exactRoomAsset(placement) : null;
      activeGesture.rotation = asset?.metadata?.rotationPolicy === 'cardinal'
        ? (activeGesture.rotation + 90) % 360 : 0;
      updateRoomPlacementGhostDom();
      return;
    }
    if (['Delete', 'Backspace', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].includes(event.key)) {
      event.preventDefault(); return;
    }
  }
  const placementShortcutSurface = event.target.closest('[data-room-board], .room-inspector, [data-room-control="rotate-placement-ghost"]');
  if (!placementShortcutSurface) return;
  const variant = displayedRoomVariant(); if (!variant || variant.lifecycle !== 'DRAFT' || !roomPinnedAssetsReady(variant)) return;
  if ((event.key === 'r' || event.key === 'R') && state.roomUi.selectedPaletteAssetId) {
    event.preventDefault();
    const asset = exactSelectedRoomPaletteAsset();
    state.roomUi.placementRotation = asset?.metadata?.rotationPolicy === 'cardinal'
      ? (state.roomUi.placementRotation + 90) % 360 : 0;
    renderWorkspace({ preserveRoomDraft: true }); return;
  }
  const placement = variant.placements.find(({ placementId }) => placementId === state.roomUi.selectedPlacementId);
  if (!placement) return;
  if (event.key === 'r' || event.key === 'R') {
    event.preventDefault(); await moveRoomPlacement(placement, placement.anchor, (placement.rotation + 90) % 360); return;
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    if (roomMoveTools.isLocked()) { event.preventDefault(); return; }
    event.preventDefault(); await removeRoomPlacement(placement); return;
  }
  const delta = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowRight: [1, 0] }[event.key];
  if (delta) {
    event.preventDefault();
    await moveRoomPlacement(placement, { x: placement.anchor.x + delta[0], y: placement.anchor.y + delta[1] }, placement.rotation);
  }
});

elements['workspace-content'].addEventListener('click', async (event) => {
  const previewRotation = event.target.closest('[data-asset-preview-rotation]');
  if (previewRotation) {
    const rotation = Number(previewRotation.dataset.assetPreviewRotation);
    state.assetUi.previewRotations[previewRotation.dataset.previewKey] = rotation;
    const selectedAsset = exactSelectedRoomPaletteAsset();
    if (selectedAsset && previewRotation.dataset.previewKey === `room:${selectedAsset.assetId}`) {
      state.roomUi.placementRotation = rotation; state.roomUi.placementHover = null;
    }
    renderWorkspace({ preserveAssetDraft: true, preserveRoomDraft: true });
    return;
  }
  const copy = event.target.closest('[data-copy-canonical]');
  if (copy) {
    try {
      await navigator.clipboard.writeText(copy.dataset.copyCanonical);
      showToast('Canonical ID copied.');
    } catch {
      showToast('COPY_UNAVAILABLE: Select the visible canonical ID and copy it manually.');
    }
    return;
  }
  const selectAsset = event.target.closest('[data-select-asset]');
  if (selectAsset) {
    state.assetUi.selectedAssetId = selectAsset.dataset.selectAsset;
    const asset = currentAssetLibrary().assets.find((entry) => entry.assetId === selectAsset.dataset.selectAsset);
    if (asset) openAssetEditor({ asset, trigger: selectAsset });
    return;
  }
  const reset = event.target.closest('[data-reset-proposal-draft]');
  if (reset) {
    delete state.assetUi.decisionDrafts[reset.dataset.resetProposalDraft];
    state.assetUi.dirty = false; state.assetUi.conflict = null;
    const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === reset.dataset.resetProposalDraft);
    state.assetUi.decisionContext = proposal ? {
      projectId: state.project.projectId,
      proposalId: proposal.proposalId,
      proposalVersion: proposal.proposalVersion,
    } : null;
    renderWorkspace({ preserveAssetDraft: true });
    return;
  }

  const decide = event.target.closest('[data-proposal-decision]');
  const apply = event.target.closest('[data-proposal-apply]');
  const lifecycle = event.target.closest('[data-asset-lifecycle]');
  if ((!decide && !apply && !lifecycle) || !state.project || !state.agentAccessCsrf
      || state.assetMutationPending || state.cutterPending || state.sourceMutationPending) return;
  const operationProjectId = state.project.projectId;
  const operationRevision = state.project.revision;
  const operationCsrf = state.agentAccessCsrf;
  let operation;
  let target;
  let path;
  let successMessage;
  if (decide) {
    const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === decide.dataset.proposalDecision);
    if (!proposal || proposal.state !== 'PENDING'
        || proposal.proposalVersion !== Number(decide.dataset.proposalVersion)
        || state.assetUi.conflict?.proposalId === proposal.proposalId) {
      showToast('PROPOSAL_CONTEXT_CHANGED: Reload the authoritative proposal before deciding.'); return;
    }
    const decisions = [];
    for (const item of proposal.items) {
      const draft = decisionDraft(proposal, item);
      const reason = draft.reason.trim();
      if (draft.disposition === 'REJECTED' && !reason) {
        showToast(`A rejection reason is required for ${item.name}.`);
        elements['workspace-content'].querySelector(`[data-proposal-reason="${CSS.escape(item.itemId)}"]`)?.focus();
        return;
      }
      decisions.push({ itemId: item.itemId, disposition: draft.disposition, reason: draft.disposition === 'REJECTED' ? reason : null });
    }
    if (!window.confirm(`Record this complete ${decisions.length}-item decision? Applying the accepted subset remains a separate step.`)) return;
    target = proposal.proposalId;
    path = `/api/projects/${encodeURIComponent(operationProjectId)}/asset-proposals/${encodeURIComponent(target)}/decision`;
    operation = {
      expectedRevision: operationRevision,
      idempotencyKey: assetOperationKey('asset-proposal-decision', target, operationProjectId),
      expectedProposalVersion: proposal.proposalVersion,
      decisions,
      confirm: true,
    };
    successMessage = 'Complete proposal decision recorded.';
  } else if (apply) {
    const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === apply.dataset.proposalApply);
    if (!proposal || proposal.state !== 'DECIDED'
        || proposal.proposalVersion !== Number(apply.dataset.proposalVersion)) {
      showToast('PROPOSAL_CONTEXT_CHANGED: Reload the authoritative proposal before applying.'); return;
    }
    const accepted = proposal.items.filter((item) => item.decision?.disposition === 'ACCEPTED').length;
    if (!window.confirm(`Apply exactly ${accepted} accepted item${accepted === 1 ? '' : 's'} as one atomic revision? Rejected items create no assets.`)) return;
    target = proposal.proposalId;
    path = `/api/projects/${encodeURIComponent(operationProjectId)}/asset-proposals/${encodeURIComponent(target)}/apply`;
    operation = {
      expectedRevision: operationRevision,
      idempotencyKey: assetOperationKey('asset-proposal-apply', target, operationProjectId),
      expectedProposalVersion: proposal.proposalVersion,
      confirm: true,
    };
    successMessage = `Applied ${accepted} accepted asset${accepted === 1 ? '' : 's'} atomically.`;
  } else {
    const asset = currentAssetLibrary().assets.find(({ assetId }) => assetId === lifecycle.dataset.assetLifecycle);
    if (!asset || asset.assetVersion !== Number(lifecycle.dataset.assetVersion)
        || asset.metadataVersion !== Number(lifecycle.dataset.metadataVersion)) {
      showToast('ASSET_CONTEXT_CHANGED: Reload the authoritative asset before promotion.'); return;
    }
    const targetLifecycle = lifecycle.dataset.targetLifecycle;
    const acceptedWarningFindingIds = [...elements['workspace-content'].querySelectorAll(
      `[data-warning-disposition][data-asset-id="${CSS.escape(asset.assetId)}"]:checked`,
    )].map((input) => input.dataset.warningDisposition);
    if (!window.confirm(`${targetLifecycle === 'FINAL' ? 'Finalize' : 'Promote'} ${asset.name} to ${targetLifecycle}? This creates a new immutable asset version.`)) return;
    target = asset.assetId;
    path = `/api/projects/${encodeURIComponent(operationProjectId)}/assets/${encodeURIComponent(target)}/lifecycle`;
    operation = {
      expectedRevision: operationRevision,
      idempotencyKey: assetOperationKey('asset-lifecycle', `${target}:${targetLifecycle}`, operationProjectId),
      expectedAssetVersion: asset.assetVersion,
      expectedMetadataVersion: asset.metadataVersion,
      targetLifecycle,
      acceptedWarningFindingIds,
      confirm: true,
    };
    successMessage = `${asset.name} promoted to ${targetLifecycle}.`;
  }

  const operationKind = decide ? 'asset-proposal-decision' : apply ? 'asset-proposal-apply' : 'asset-lifecycle';
  const operationTarget = lifecycle ? `${target}:${lifecycle.dataset.targetLifecycle}` : target;
  setAssetMutationPending(true); renderWorkspace({ preserveAssetDraft: true });
  try {
    const response = await api(path, {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
      body: JSON.stringify(operation),
    });
    if (response.projectId !== operationProjectId || response.revision !== operationRevision + 1
        || state.project?.projectId !== operationProjectId) {
      const error = new Error('The mutation response did not match the captured project and revision context.');
      error.code = 'ASSET_CONTEXT_CHANGED'; throw error;
    }
    clearAssetOperationKey(operationKind, operationTarget, operationProjectId);
    if (decide) {
      delete state.assetUi.decisionDrafts[target]; state.assetUi.dirty = false;
      state.assetUi.conflict = null;
    }
    await loadProject(operationProjectId, { preserveWorkspaceIfUnchanged: true });
    if (apply) {
      const proposal = currentAssetLibrary().proposals.find(({ proposalId }) => proposalId === target);
      state.assetUi.selectedAssetId = proposal?.items.find((item) => item.decision?.disposition === 'ACCEPTED')?.assetId ?? null;
      successMessage += ' Draft assets can now be placed in a draft room. Finalization remains a separate decision.';
    }
    showToast(successMessage);
  } catch (error) {
    if (operationStillCurrent()) operationCutter.error = `${error.code || 'ERROR'}: ${error.message}`;
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    if (state.project?.projectId === operationProjectId) {
      await loadProject(operationProjectId, { preserveWorkspaceIfUnchanged: true }).catch(() => {});
    }
  } finally {
    setAssetMutationPending(false); renderWorkspace({ preserveAssetDraft: true });
  }
});

function stableUiId(prefix, name = '') {
  const slug = name.trim().toLocaleLowerCase('en-US').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || prefix;
  return `${prefix}:${slug}:${crypto.randomUUID().slice(0, 8)}`;
}

// Only confirmed placement moves can retain the rest of the project projection.
// Their existing command result identifies the exact immutable Room, while the
// existing narrow query supplies its authoritative findings and placement data.
function confirmedRoomMoveProjection({ response, query, projectId, revision, previous, moves }) {
  const result = response?.value, entry = query?.variants?.length === 1 ? query.variants[0] : null;
  const room = entry?.current;
  if (!previous || response?.schemaVersion !== 1 || response.projectId !== projectId || response.revision !== revision + 1
      || query?.schemaVersion !== 1 || query.projectId !== projectId || query.revision !== response.revision
      || result?.roomVariantId !== previous.roomVariantId || result.roomVariantVersion !== previous.version + 1
      || entry?.roomVariantId !== previous.roomVariantId || entry.headVersion !== result.roomVariantVersion
      || room?.roomVariantId !== previous.roomVariantId || room.version !== result.roomVariantVersion
      || typeof result.contentFingerprint !== 'string' || !result.contentFingerprint
      || room.contentFingerprint !== result.contentFingerprint || room.createdRevision !== response.revision
      || room.lifecycle !== previous.lifecycle || !Array.isArray(room.findings)
      || !Array.isArray(room.placements) || room.placements.length !== previous.placements.length
      || !Array.isArray(moves) || !moves.length) return null;
  const byId = new Map(room.placements.map(value => [value.placementId, value]));
  const requested = new Map(moves.map(value => [value.placementId, value]));
  if (byId.size !== room.placements.length || requested.size !== moves.length
      || moves.some(move => !previous.placements.some(value => value.placementId === move.placementId && value.assetId === move.expectedAssetId))) return null;
  for (const prior of previous.placements) {
    const next = byId.get(prior.placementId), move = requested.get(prior.placementId);
    const expected = move ? { ...prior, anchor: move.anchor, rotation: move.rotation } : prior;
    // Compare every placement field, including the immutable exact asset pins
    // and provenance; object field ordering is not part of the wire contract.
    if (!next || Object.keys(next).length !== Object.keys(expected).length
        || Object.keys(expected).some(key => JSON.stringify(next[key]) !== JSON.stringify(expected[key]))) return null;
  }
  return room;
}

async function refreshConfirmedRoomMove(response, context, body) {
  const owns = () => state.project?.projectId === context.projectId
    && state.project.revision === context.revision && state.workspace === 'rooms'
    && state.roomNavigation.route === 'editor' && state.roomUi.view === 'editor'
    && currentRoomVariant().variant === context.previous;
  if (!owns() || body.expectedRoomVariantVersion !== context.previous.version) return false;
  const query = await api(`/api/projects/${encodeURIComponent(context.projectId)}/rooms/${encodeURIComponent(context.previous.roomVariantId)}?includeVersions=false&includeProposals=false`, { signal: AbortSignal.timeout(15_000) });
  if (!owns()) return false;
  const room = confirmedRoomMoveProjection({ response, query, ...context, moves: body.moves });
  if (!room) return false;
  const entry = currentRoomLibrary().variants.find(value => value.roomVariantId === room.roomVariantId);
  if (!entry || entry.headVersion !== context.previous.version || entry.versions.some(value => value.version === room.version)) return false;
  // Supersede even a passive load started while this narrow query was pending.
  projectLoadGeneration += 1;
  entry.versions.push(room); entry.headVersion = room.version; state.project.revision = response.revision;
  if (state.roomUi.pinnedAssets.status === 'ready'
      && state.roomUi.pinnedAssets.key === roomPinnedAssetsKey(roomPinnedAssetsContext(context.projectId, context.revision, context.previous))) {
    state.roomUi.pinnedAssets.key = roomPinnedAssetsKey(roomPinnedAssetsContext(context.projectId, response.revision, room));
  } else if (state.roomUi.pinnedAssets.key !== null) cancelRoomPinnedAssets();
  state.roomUi.shapeDraft = null; state.roomUi.selectedFinding = null;
  if (response.event && !state.activity.some(value => value.eventId === response.event.eventId)) state.activity.push(response.event);
  const option = [...elements['project-select'].options].find(value => value.value === context.projectId);
  if (option) option.textContent = `${state.project.snapshot.project.name} · r${response.revision}`;
  cancelRoomPreviewLoad();
  return true;
}

function refreshConfirmedRoomMoveDom() {
  const root = elements['workspace-content'], { variant } = currentRoomVariant();
  refreshRoomSurfaceDom({ placements: true });
  root.querySelector('.room-inspector')?.replaceWith(renderRoomInspector(variant, state.project.snapshot));
  root.querySelector('.room-lifecycle')?.replaceWith(renderRoomLifecycle(variant));
  for (const findings of root.querySelectorAll('.room-findings')) {
    if (!findings.closest('.room-inspector')) findings.replaceWith(renderRoomFindings(variant));
  }
  restoreRoomDomState();
}

function renderRoomMoveDisplay({ statusOnly = false } = {}) {
  if (state.workspace !== 'rooms' || state.roomNavigation.route !== 'editor') return;
  captureRoomDomState({ preserveActiveKey: true });
  const root = elements['workspace-content'], { variant } = currentRoomVariant();
  const board = root.querySelector('[data-room-board]');
  if (board && variant && !statusOnly) {
    // Keep existing placement nodes too: an acknowledgement must not destroy
    // pointer capture while the next drag is already under way.
    const nodes = new Map([...board.querySelectorAll('.room-placement')].map(node => [node.dataset.placementId, node]));
    const placements = roomMoveTools.project(variant).placements;
    const visibleIds = new Set(placements.filter(placement => state.roomUi.layers[placement.layer]).map(placement => placement.placementId));
    for (const [placementId, node] of nodes) if (!visibleIds.has(placementId)) node.remove();
    for (const placement of placements) {
      if (!state.roomUi.layers[placement.layer]) continue;
      const existing = nodes.get(placement.placementId);
      if (existing && existing.dataset.roomPositionKey === `${placement.anchor.x}:${placement.anchor.y}:${placement.rotation}`
          && existing.dataset.selected === String(state.roomUi.selectedPlacementId === placement.placementId)) continue;
      const next = renderRoomPlacement(placement, state.project.snapshot);
      if (!next) continue;
      const old = existing;
      if (!old) { board.append(next); continue; }
      const visualChanged = old.dataset.roomVisualKey !== next.dataset.roomVisualKey;
      old.style.cssText = next.style.cssText;
      for (const attribute of next.attributes) if (attribute.name !== 'style') old.setAttribute(attribute.name, attribute.value);
      // Cardinal imagery needs its inner visual transform as well as bounds.
      if (visualChanged) old.replaceChildren(...next.childNodes);
    }
    root.querySelector('.room-inspector')?.replaceWith(renderRoomInspector(variant, state.project.snapshot));
  }
  if (variant) root.querySelector('.room-tool-options')?.replaceWith(renderRoomToolOptions(variant));
  setRoomMutationPending(roomMoveTools.isLocked());
  if (variant) applyRoomShapeDraftLock(root, variant);
  restoreRoomDomState();
  updateRoomPlacementGhostDom();
}

const roomMoveTools = createRoomEditorDraft({
  context() {
    const { variant } = currentRoomVariant();
    if (!variant || !state.project) return null;
    const blocked = manualProjectRefreshActive ? 'Wait for Refresh live status to finish. Nothing was changed.'
      : !state.agentAccessCsrf || state.uiMode === 'remote' ? 'Editing is available in the local Studio session only.'
      : state.workspace !== 'rooms' || state.roomNavigation.route !== 'editor' || state.roomUi.view !== 'editor' ? 'Open the Room editor first.'
      : variant.lifecycle !== 'DRAFT' ? 'Only an editable draft Room can be changed.'
      : state.roomUi.pendingPlacementAdd || roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isLocked() ? 'Resolve the current Room operation first.'
      : state.roomMutationPending && !roomMoveTools.isLocked() ? 'Wait for the current Room operation to finish.'
      : !roomPinnedAssetsReady(variant) ? 'Wait for the exact saved Asset versions to load.' : '';
    return { projectId: state.project.projectId, revision: state.project.revision, room: variant, blocked };
  },
  send(request) {
    return api(`/api/projects/${encodeURIComponent(request.projectId)}/rooms/${encodeURIComponent(request.roomVariantId)}/editor-save`, {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf }, body: request.serialized,
      signal: AbortSignal.timeout(15_000),
    });
  },
  async adopt(response, request, previous, draft, { forceRead = false } = {}) {
    if (state.project?.projectId !== request.projectId || currentRoomVariant().variant?.roomVariantId !== request.roomVariantId) throw new Error('Return to the original Room to confirm the saved changes.');
    let room = forceRead ? null : response.value?.roomVariant;
    if (!room) {
      const query = await api(`/api/projects/${encodeURIComponent(request.projectId)}/rooms/${encodeURIComponent(request.roomVariantId)}?includeVersions=false&includeProposals=false`, { signal: AbortSignal.timeout(15_000) });
      if (query.projectId !== request.projectId || query.revision !== response.revision) throw new Error('The exact saved Room is not available yet.');
      room = query.variants?.find(entry => entry.roomVariantId === request.roomVariantId)?.current;
    }
    if (!room || room.roomVariantId !== previous.roomVariantId || room.version !== previous.version + 1
        || room.createdRevision !== response.revision || room.lifecycle !== previous.lifecycle
        || room.contentFingerprint !== response.value.contentFingerprint || !Array.isArray(room.findings)) throw new Error('The exact saved Room identity could not be verified.');
    if (!roomEditorSavedMatches(room, draft)) throw new Error('The saved content did not match the requested Room draft.');
    const entry = currentRoomVariant().entry;
    if (state.project.revision !== request.body.expectedRevision || entry.headVersion !== previous.version) throw new Error('The project changed while confirming the saved Room.');
    if (!entry.versions.some(value => value.version === room.version)) entry.versions.push(room);
    entry.headVersion = room.version; state.project.revision = response.revision;
    if (state.roomUi.pinnedAssets.status === 'ready') state.roomUi.pinnedAssets.key = roomPinnedAssetsKey(roomPinnedAssetsContext(request.projectId, response.revision, room));
    state.roomUi.shapeDraft = null; state.roomUi.shapeConflict = null; state.roomUi.selectedFinding = null;
    if (response.event && !state.activity.some(value => value.eventId === response.event.eventId)) state.activity.push(response.event);
    const option = [...elements['project-select'].options].find(value => value.value === request.projectId);
    if (option) option.textContent = `${state.project.snapshot.project.name} · r${response.revision}`;
    projectLoadGeneration += 1; cancelRoomPreviewLoad(); return true;
  },
  changed(kind) {
    const moveState = roomMoveTools.getState(), variant = currentRoomVariant().variant;
    if (kind === 'discard' || kind === 'saved') state.roomUi.lastShapeEdit = null;
    roomMoveResultNotice = !moveState.pending && moveState.message && moveState.message !== 'Saved' && variant
      ? { message: moveState.message, projectId: state.project?.projectId, revision: state.project?.revision,
        roomVariantId: variant.roomVariantId, version: variant.version } : null;
    if (roomMoveTools.hasPending()) { cancelPassiveProjectRefresh(); projectLoadGeneration += 1; }
    state.roomUi.shapeDraft = null; state.roomUi.shapeConflict = null;
    if (kind === 'move' || kind === 'surface' || kind === 'status') renderRoomMoveDisplay({ statusOnly: kind === 'status' });
    else if (state.workspace === 'rooms') renderWorkspace({ preserveRoomDraft: true });
  },
});

async function executeRoomMutation({ operation, target, path, body, successMessage, onBeforeReload = null, capturedRequest = null, onFailure = null }) {
  if (['room-shape-set', 'room-placement-add', 'room-placement-remove', 'room-connectors-set', 'room-resize', 'room-intent-set'].includes(operation)) {
    const applied = roomMoveTools.apply(operation, body);
    if (applied) { onBeforeReload?.(); showToast('Unsaved changes. Save changes keeps all Room edits together.'); }
    return applied;
  }
  if (roomMoveTools.hasPending()) { showToast('Save or discard all Room changes before this separate action.'); return false; }
  if (operation === 'room-placement-move' && manualProjectRefreshActive) {
    showToast('Wait for Refresh live status to finish, then move or rotate the placement. Nothing was changed.'); return false;
  }
  if (roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isLocked()) { showToast('Resolve the current Surface operation first.'); return false; }
  if (!state.project || !state.agentAccessCsrf || state.roomMutationPending) return false;
  if (!['room-archetype-create', 'room-variant-create'].includes(operation) && !roomPinnedAssetsReady(currentRoomVariant().variant)) {
    showToast('Wait for the exact saved Asset versions before editing this Room.'); return false;
  }
  if (operation !== 'room-shape-set' && state.roomUi.shapeDraft?.dirty) {
    showToast('Save or discard shape changes before changing other room data.'); return false;
  }
  if (capturedRequest && capturedRequest.projectId !== state.project.projectId) return false;
  const projectId = state.project.projectId; const revision = capturedRequest?.revision ?? state.project.revision; const csrf = state.agentAccessCsrf;
  const moveContext = operation === 'room-placement-move'
    ? { projectId, revision, previous: currentRoomVariant().variant } : null;
  if (moveContext) { cancelPassiveProjectRefresh(); captureRoomDomState(); projectLoadGeneration += 1; }
  let postConfirmed = false, narrowMoveSaved = false;
  setRoomMutationPending(true);
  try {
    const response = await api(path, {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': csrf },
      body: JSON.stringify({ expectedRevision: revision, idempotencyKey: capturedRequest?.idempotencyKey ?? roomOperationKey(operation, target, projectId), ...body }),
    });
    if (response.projectId !== projectId || response.revision !== revision + 1 || state.project?.projectId !== projectId) {
      const error = new Error('The room mutation response did not match the captured project and revision context.');
      error.code = 'ROOM_CONTEXT_CHANGED'; throw error;
    }
    postConfirmed = true;
    clearRoomOperationKey(operation, target, projectId);
    onBeforeReload?.();
    if (moveContext) narrowMoveSaved = await refreshConfirmedRoomMove(response, moveContext, body).catch(() => false);
    if (!narrowMoveSaved) await loadProject(projectId, { preserveWorkspaceIfUnchanged: true });
    showToast(successMessage); return true;
  } catch (error) {
    onFailure?.(error, { postConfirmed });
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    if (state.project?.projectId === projectId) await loadProject(projectId, { preserveWorkspaceIfUnchanged: true }).catch(() => {});
    return false;
  } finally {
    setRoomMutationPending(false);
    if (narrowMoveSaved) refreshConfirmedRoomMoveDom();
    else renderWorkspace({ preserveRoomDraft: true });
  }
}

async function executeRoomCreation(request = null) {
  const nav = state.roomNavigation, creation = nav.creation;
  if (!creation || !state.project || state.roomMutationPending) return false;
  if (!state.agentAccessCsrf) { showToast('Creation requires a local Studio session. Refresh the connection before trying again.'); return false; }
  if (!creation.attempt) {
    if (!request) return false;
    creation.attempt = { ...structuredClone(request), capturedRequest: {
      projectId: state.project.projectId, revision: state.project.revision,
      idempotencyKey: roomOperationKey(request.operation, request.target, state.project.projectId),
    } };
  }
  const attempt = creation.attempt; const wasUncertain = creation.uncertain === true;
  let definitelyRejected = false;
  const result = await executeRoomMutation({ ...attempt, onFailure(error, { postConfirmed }) {
    definitelyRejected = !wasUncertain && !postConfirmed && Number.isInteger(error.status) && error.status >= 400 && error.status < 500;
  } });
  if (state.project?.projectId !== attempt.capturedRequest.projectId || state.roomNavigation !== nav || nav.creation !== creation) return false;
  const library = currentRoomLibrary();
  const saved = attempt.operation === 'room-variant-create'
    ? exactRoomHead(library.variants.find(entry => entry.roomVariantId === attempt.target))
    : library.archetypes.find(entry => entry.roomArchetypeId === attempt.target && entry.version === 1);
  if (saved) {
    clearRoomOperationKey(attempt.operation, attempt.target, attempt.capturedRequest.projectId);
    if (attempt.operation === 'room-variant-create') return openCreatedRoom(attempt.capturedRequest.projectId, attempt.target);
    nav.creation = null; nav.tab = 'templates'; nav.route = 'template'; nav.templateId = attempt.target; nav.templateVersion = saved.version; nav.origin = null;
    nav.lastCreated = { tab: 'templates', id: attempt.target, name: saved.displayName };
    renderWorkspace(); window.scrollTo(0, 0); return true;
  }
  if (definitelyRejected && !result) {
    clearRoomOperationKey(attempt.operation, attempt.target, attempt.capturedRequest.projectId);
    creation.attempt = null; creation.uncertain = false;
  } else creation.uncertain = true;
  renderWorkspace(); return false;
}

function roomManipulationContext(variant, placement = null) {
  return {
    projectId: state.project.projectId,
    projectRevision: state.project.revision,
    roomVariantId: variant.roomVariantId,
    roomVersion: variant.version,
    placementId: placement?.placementId ?? null,
    expectedAssetId: placement?.assetId ?? null,
  };
}

function roomManipulationContextMatches(context, variant, placement = null) {
  return Boolean(context && state.project
    && state.project.projectId === context.projectId
    && state.project.revision === context.projectRevision
    && variant?.roomVariantId === context.roomVariantId
    && variant?.version === context.roomVersion
    && (!context.placementId || (placement?.placementId === context.placementId
      && placement?.assetId === context.expectedAssetId)));
}

async function moveRoomPlacement(placement, anchor, rotation, context = null) {
  const { variant } = currentRoomVariant();
  if (!variant || !placement || (anchor.x === placement.anchor.x && anchor.y === placement.anchor.y && rotation === placement.rotation)) return false;
  const captured = context ?? roomManipulationContext(variant, placement);
  if (!roomManipulationContextMatches(captured, variant, placement)) {
    showToast('ROOM_CONTEXT_CHANGED: The placement was not changed because its rendered room context is stale.');
    return false;
  }
  const displayed = displayedRoomVariant();
  const model = roomPlacementGhostModel({ variant: displayed, snapshot: state.project.snapshot, asset: exactRoomAsset(placement), anchor, rotation, layer: placement.layer, ignorePlacementId: placement.placementId });
  if (!model.allowed) { showToast(model.message); return false; }
  return roomMoveTools.enqueue({ placementId: placement.placementId, expectedAssetId: placement.assetId, anchor, rotation });
}

async function removeRoomPlacement(placement, context = null) {
  const { variant } = currentRoomVariant(); if (!variant || !placement) return false;
  const captured = context ?? roomManipulationContext(variant, placement);
  if (!roomManipulationContextMatches(captured, variant, placement)) {
    showToast('ROOM_CONTEXT_CHANGED: The placement was not removed because its rendered room context is stale.'); return false;
  }
  if (!window.confirm(`Remove placement ${placement.placementId}? The prior immutable room version remains available.`)) return false;
  const basePath = `/api/projects/${encodeURIComponent(captured.projectId)}/rooms/${encodeURIComponent(captured.roomVariantId)}`;
  return executeRoomMutation({
    operation: 'room-placement-remove', target: `${placement.placementId}:${captured.roomVersion}`,
    path: `${basePath}/placements-remove`,
    body: { expectedRoomVariantVersion: captured.roomVersion, placements: [{ placementId: placement.placementId, expectedAssetId: captured.expectedAssetId }] },
    successMessage: 'Placement removed in a new room version.',
    onBeforeReload: () => { state.roomUi.selectedPlacementId = null; },
  });
}

async function addRoomPlacement(asset, anchor, rotation) {
  const variant = displayedRoomVariant(); if (!variant || !asset || !state.project) return false;
  const context = roomManipulationContext(variant);
  const layer = asset.kind === 'surface' ? 'STRUCTURAL_SURFACE' : 'SET_DRESSING';
  const model = roomPlacementGhostModel({ variant, snapshot: state.project.snapshot, asset, anchor, rotation, layer });
  if (!model.allowed) { showToast(`PLACEMENT_PREFLIGHT_BLOCKED: ${model.message}`); return false; }
  if (!roomManipulationContextMatches(context, variant)) {
    showToast('ROOM_CONTEXT_CHANGED: The asset was not placed because its rendered room context is stale.'); return false;
  }
  return roomMoveTools.apply('room-placement-add', { placements: [{
    placementId: stableUiId('placement', asset.name), assetId: asset.assetId, assetVersion: asset.assetVersion,
    metadataVersion: asset.metadataVersion, layer, anchor: { ...anchor }, rotation,
    variantTag: null, proposalId: null, proposalItemId: null,
  }] });
}

elements['workspace-content'].addEventListener('input', (event) => {
  const zoomSlider = event.target.closest('[data-room-zoom-slider]');
  if (zoomSlider) {
    state.roomUi.zoom = 'custom'; state.roomUi.zoomPercent = Number(zoomSlider.value);
    renderWorkspace({ preserveRoomDraft: true });
    return;
  }
  const search = event.target.closest('[data-room-palette-search]');
  if (search) {
    const start = search.selectionStart; state.roomUi.paletteSearch = search.value; renderWorkspace({ preserveRoomDraft: true });
    const replacement = elements['workspace-content'].querySelector('[data-room-palette-search]'); replacement?.focus();
    if (replacement && start !== null) replacement.setSelectionRange(start, start);
    return;
  }
  const reason = event.target.closest('[data-room-proposal-reason]');
  if (!reason) return;
  const proposal = currentRoomLibrary().proposals.find(({ proposalId }) => proposalId === reason.dataset.proposalId);
  const item = proposal?.items.find(({ itemId }) => itemId === reason.dataset.roomProposalReason);
  if (!proposal || !item || proposal.state !== 'PENDING') return;
  roomProposalDraft(proposal, item).reason = reason.value; state.roomUi.dirty = true;
});

elements['workspace-content'].addEventListener('change', (event) => {
  const roomSelect = event.target.closest('[data-room-variant-select]');
  if (roomSelect) {
    if (roomMoveTools.hasPending()) { roomSelect.value = state.roomUi.selectedRoomVariantId; showToast('Save or discard all Room changes before switching Rooms.'); return; }
    if (roomSurfaceTools.hasUnresolved() || roomSurfaceTools.isLocked()) {
      roomSelect.value = state.roomUi.selectedRoomVariantId;
      showToast('Resolve the current Surface save before switching rooms.'); return;
    }
    if (state.roomUi.pendingPlacementAdd) {
      showToast('A placement is not yet confirmed. Choose its original cell again before switching rooms.');
      renderWorkspace({ preserveRoomDraft: true }); return;
    }
    if ((state.roomUi.dirty || state.roomUi.shapeDraft?.dirty) && !window.confirm('Discard the unsaved room draft and switch rooms?')) { renderWorkspace({ preserveRoomDraft: true }); return; }
    state.roomUi.selectedRoomVariantId = roomSelect.value; state.roomUi.selectedPlacementId = null; state.roomUi.selectedConnectorId = null; state.roomUi.selectedFinding = null;
    clearRoomPaletteAsset(); state.roomUi.previewAssetId = null; state.roomUi.selectedProposalId = null; state.roomUi.dirty = false; state.roomUi.conflict = null;
    state.roomUi.placementHover = null; state.roomUi.placementGesture = null; state.roomUi.placementRotation = 0;
    state.roomUi.shapeDraft = null; state.roomUi.shapeConflict = null; renderWorkspace(); return;
  }
  const layer = event.target.closest('[data-room-layer]');
  if (layer) { state.roomUi.layers[layer.dataset.roomLayer] = layer.checked; renderWorkspace({ preserveRoomDraft: true }); return; }
  const proposalSelect = event.target.closest('[data-room-proposal-select]');
  if (proposalSelect) {
    if (state.roomUi.dirty && !window.confirm('Discard the current room proposal decision draft?')) { renderWorkspace({ preserveRoomDraft: true }); return; }
    state.roomUi.selectedProposalId = proposalSelect.value; state.roomUi.dirty = false; state.roomUi.conflict = null;
    const proposal = currentRoomLibrary().proposals.find(({ proposalId }) => proposalId === proposalSelect.value);
    state.roomUi.decisionContext = proposal ? { proposalId: proposal.proposalId, proposalVersion: proposal.proposalVersion } : null;
    renderWorkspace({ preserveRoomDraft: true }); return;
  }
  const disposition = event.target.closest('[data-room-proposal-disposition]');
  if (!disposition) return;
  const proposal = currentRoomLibrary().proposals.find(({ proposalId }) => proposalId === disposition.dataset.proposalId);
  const item = proposal?.items.find(({ itemId }) => itemId === disposition.dataset.roomProposalDisposition);
  if (!proposal || !item || proposal.state !== 'PENDING') return;
  const draft = roomProposalDraft(proposal, item); draft.disposition = disposition.value; if (draft.disposition === 'ACCEPTED') draft.reason = '';
  state.roomUi.dirty = true; state.roomUi.decisionContext = { proposalId: proposal.proposalId, proposalVersion: proposal.proposalVersion }; renderWorkspace({ preserveRoomDraft: true });
});

elements['workspace-content'].addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-room-form]'); if (!form) return; event.preventDefault();
  if (!state.project || state.roomMutationPending) return;
  if (['archetype', 'variant'].includes(form.dataset.roomForm)) {
    const blockedReason = roomCreationBlockedReason();
    if (blockedReason) { showToast(blockedReason); return; }
    if (state.roomNavigation.creation?.attempt) { await executeRoomCreation(); return; }
  }
  const data = new FormData(form); const projectId = state.project.projectId; const variant = displayedRoomVariant();
  if (form.dataset.roomForm === 'archetype') {
    const displayName = String(data.get('displayName')); const kind = String(data.get('kind')); const preferredWidth = Number(data.get('width')); const preferredHeight = Number(data.get('height'));
    const roomArchetypeId = stableUiId('archetype', displayName);
    await executeRoomCreation({ operation: 'room-archetype-create', target: roomArchetypeId, path: `/api/projects/${encodeURIComponent(projectId)}/room-archetypes`, body: {
      roomArchetypeId, kind, displayName, tags: [],
      dimensionPolicy: { width: { min: 3, preferred: preferredWidth, max: 64 }, height: { min: 3, preferred: preferredHeight, max: 64 } },
      structuralBands: { left: 0, right: 0, top: 0, bottom: 0 }, orientation: kind === 'hallway' ? 'horizontal' : 'any',
      connectorPolicy: kind === 'hallway' ? { min: 2, max: 32, requiredSides: ['east', 'west'] } : { min: 1, max: 32, requiredSides: [] },
      allowedAssetKinds: ['surface', 'prop', 'item'], allowedTags: [], requiredTags: [], rationality: 'neutral', governingRuleRefs: [],
    }, successMessage: 'Room template saved. Choose it and name a room to begin editing.' });
    return;
  }
  if (form.dataset.roomForm === 'variant') {
    const roomArchetypeId = String(data.get('roomArchetypeId')); const archetype = currentRoomLibrary().archetypes.find((candidate) => candidate.roomArchetypeId === roomArchetypeId && candidate.version === state.roomNavigation.creation?.templateVersion);
    if (!archetype) { showToast('Choose a current saved template before creating the room.'); return; }
    const displayName = String(data.get('displayName')); const roomVariantId = stableUiId('room', displayName);
    const width = Number(data.get('width')); const height = Number(data.get('height'));
    const connectors = archetype?.kind === 'hallway' ? [
      { connectorId: stableUiId('connector', 'west'), side: 'west', offset: 1, width: 1, kind: 'opening', clearanceInside: 1, clearanceOutside: 1, required: true, tags: [], compatibilityProfile: null },
      { connectorId: stableUiId('connector', 'east'), side: 'east', offset: 1, width: 1, kind: 'opening', clearanceInside: 1, clearanceOutside: 1, required: true, tags: [], compatibilityProfile: null },
    ] : [{ connectorId: stableUiId('connector', 'north'), side: 'north', offset: Math.max(0, Math.floor(width / 2)), width: 1, kind: 'opening', clearanceInside: 1, clearanceOutside: 1, required: true, tags: [], compatibilityProfile: null }];
    const intentTrace = ['game_design', 'level_design', 'room_design'].map((layer) => ({ layer, ruleId: `ui:${layer}`, summary: `Owner-authored ${layer.replace('_', ' ')} intent`, disposition: 'governing' }));
    await executeRoomCreation({ operation: 'room-variant-create', target: roomVariantId, path: `/api/projects/${encodeURIComponent(projectId)}/rooms`, body: {
      roomVariantId, roomArchetypeId, archetypeVersion: archetype.version, displayName, width, height, intentTrace, connectors, placements: [],
    }, successMessage: 'Editable room created.' });
    return;
  }
  if (!variant || !roomPinnedAssetsReady(variant)) return;
  const basePath = `/api/projects/${encodeURIComponent(projectId)}/rooms/${encodeURIComponent(variant.roomVariantId)}`;
  if (form.dataset.roomForm === 'shape-coordinates') {
    const parseCells = (value, label) => {
      const seen = new Set(); const cells = [];
      for (const [index, line] of String(value).split(/\r?\n/).entries()) {
        if (!line.trim()) continue;
        const match = /^\s*(\d+)\s*,\s*(\d+)\s*$/.exec(line);
        if (!match) throw new Error(`${label} line ${index + 1} must be x,y.`);
        const cell = { x: Number(match[1]), y: Number(match[2]) }; const key = `${cell.x},${cell.y}`;
        if (cell.x >= variant.width || cell.y >= variant.height) throw new Error(`${label} cell ${key} is outside ${variant.width}×${variant.height}.`);
        if (seen.has(key)) throw new Error(`${label} repeats ${key}.`); seen.add(key); cells.push(cell);
      }
      return cells.sort((left, right) => left.y - right.y || left.x - right.x);
    };
    try {
      const voidCells = parseCells(data.get('voidCells'), 'Outside-room coordinates');
      const blockedCells = parseCells(data.get('blockedCells'), 'Blocked coordinates'); const voidKeys = new Set(voidCells.map(({ x, y }) => `${x},${y}`));
      const overlap = blockedCells.find(({ x, y }) => voidKeys.has(`${x},${y}`));
      if (overlap) throw new Error(`Cell ${overlap.x},${overlap.y} cannot be both outside and blocked.`);
      const draft = roomShapeDraft(variant); const changed = JSON.stringify(draft.voidCells) !== JSON.stringify(voidCells) || JSON.stringify(draft.blockedCells) !== JSON.stringify(blockedCells);
      draft.voidCells = voidCells; draft.blockedCells = blockedCells; draft.dirty = roomShapeDraftChanged(variant, draft); state.roomUi.shapeConflict = null;
      state.roomUi.lastShapeEdit = changed ? 'Structured coordinates applied to the local draft.' : 'Structured coordinates already match the draft.';
      roomMoveTools.apply('room-shape-set', { voidCells, blockedCells });
    } catch (error) { showToast(`SHAPE_COORDINATES_INVALID: ${error.message}`); }
    return;
  }
  if (form.dataset.roomForm === 'resize') {
    const width = Number(data.get('width')); const height = Number(data.get('height'));
    const clippedPlacements = variant.placements.filter((placement) => { const span = roomAssetSpan(exactRoomAsset(placement), placement.rotation); return placement.anchor.x + span.width > width || placement.anchor.y + span.height > height; });
    const clippedConnectors = variant.connectors.filter((connector) => { const edge = connector.side === 'north' || connector.side === 'south' ? width : height; return connector.offset + connector.width > edge; });
    if ((clippedPlacements.length || clippedConnectors.length) && !window.confirm(`Resize requires explicit removal of ${clippedPlacements.length} clipped placement(s) and ${clippedConnectors.length} clipped connector(s). Continue?`)) return;
    await executeRoomMutation({ operation: 'room-resize', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/resize`, body: { expectedRoomVariantVersion: variant.version, width, height, removePlacementIds: clippedPlacements.map(({ placementId }) => placementId), removeConnectorIds: clippedConnectors.map(({ connectorId }) => connectorId) }, successMessage: `Room resized to ${width}×${height}.` }); return;
  }
  if (form.dataset.roomForm === 'connector') {
    const next = [...variant.connectors, { connectorId: stableUiId('connector', String(data.get('side'))), side: String(data.get('side')), offset: Number(data.get('offset')), width: Number(data.get('width')), kind: 'opening', clearanceInside: Number(data.get('clearanceInside')), clearanceOutside: 1, required: true, tags: [], compatibilityProfile: null }];
    await executeRoomMutation({ operation: 'room-connectors-set', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/connectors`, body: { expectedRoomVariantVersion: variant.version, connectors: next }, successMessage: 'Connector aperture added.' }); return;
  }
  if (form.dataset.roomForm === 'intent') {
    const intentTrace = ['game_design', 'level_design', 'room_design'].map((layer) => ({ layer, ruleId: `ui:${layer}`, summary: String(data.get(layer)), disposition: 'governing' }));
    await executeRoomMutation({ operation: 'room-intent-set', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/intent`, body: { expectedRoomVariantVersion: variant.version, intentTrace }, successMessage: 'Three-layer room intent trace saved.' });
  }
});

function captureRoomCreationInput(event) {
  const form = event.target.closest('[data-room-form="archetype"], [data-room-form="variant"]');
  const creation = state.roomNavigation.creation;
  if (!form || !creation || creation.attempt || state.roomMutationPending || !(event.target.name in creation.values)) return;
  creation.values[event.target.name] = event.target.value;
  if (event.target.name === 'roomArchetypeId') {
    const option = event.target.selectedOptions[0];
    const template = currentRoomLibrary().archetypes.find(entry => entry.roomArchetypeId === event.target.value && entry.version === Number(option?.dataset.version));
    if (!template) return;
    creation.templateVersion = template.version;
    creation.values.width = String(template.dimensionPolicy.width.preferred); creation.values.height = String(template.dimensionPolicy.height.preferred);
    renderWorkspace();
  }
}
elements['workspace-content'].addEventListener('input', captureRoomCreationInput);
elements['workspace-content'].addEventListener('change', captureRoomCreationInput);

elements['workspace-content'].addEventListener('click', (event) => {
  if (state.workspace !== 'rooms') return;
  const view = event.target.closest('[data-room-view]');
  if (view) {
    if (view.disabled || !['editor', 'preview'].includes(view.dataset.roomView)) return;
    if (view.dataset.roomView === 'preview') {
      if (roomMoveTools.hasPending() || state.roomMutationPending || state.roomUi.pendingPlacementAdd) return;
      captureRoomDomState({ preserveActiveKey: true });
      state.roomUi.editorDomState = state.roomUi.domState ? structuredClone(state.roomUi.domState) : null;
      state.roomUi.view = 'preview'; state.roomUi.previewSelectedEntityId = null;
      renderWorkspace();
      requestAnimationFrame(() => {
        const preview = elements['workspace-content'].querySelector('[data-room-preview]');
        preview?.focus({ preventScroll: true });
      });
    } else {
      cancelRoomPreviewLoad(); state.roomUi.view = 'editor'; state.roomUi.previewSelectedEntityId = null;
      const editorDomState = state.roomUi.editorDomState; renderWorkspace();
      state.roomUi.domState = editorDomState; restoreRoomDomState();
    }
    return;
  }
  const retry = event.target.closest('[data-preview-retry]');
  if (retry) {
    const { variant } = currentRoomVariant(); if (!variant) return;
    const domState = captureRoomPreviewDomState(retry);
    beginRoomPreviewLoad(roomPreviewBinding(variant), { retry: true }); renderWorkspace(); restoreRoomPreviewDomState(domState); return;
  }
  const inspect = event.target.closest('[data-preview-inspect]');
  if (inspect) {
    const scene = state.roomUi.preview.scene;
    if (!scene?.entities.some(({ entityId }) => entityId === inspect.dataset.previewInspect)) return;
    const domState = captureRoomPreviewDomState(inspect);
    state.roomUi.previewSelectedEntityId = state.roomUi.previewSelectedEntityId === inspect.dataset.previewInspect
      ? null : inspect.dataset.previewInspect;
    renderWorkspace(); restoreRoomPreviewDomState(domState);
  }
});

elements['workspace-content'].addEventListener('click', async (event) => {
  const control = event.target.closest('[data-room-control]'); if (!control || state.workspace !== 'rooms') return;
  const action = control.dataset.roomControl;
  if (roomMoveTools.isLocked() && action !== 'zoom') return;
  if (action === 'editor-save') { await roomMoveTools.save(); return; }
  if (action === 'editor-discard') {
    if (roomMoveTools.hasPending() && window.confirm('Discard all unsaved Room changes? The saved Room remains unchanged.')) roomMoveTools.discard();
    return;
  }
  if (!roomMoveTools.hasPending() && !['move-placement', 'rotate-placement'].includes(action)) roomMoveResultNotice = null;
  if (['palette-search', 'layer', 'room-select', 'proposal-select', 'proposal-disposition', 'proposal-reason'].includes(action)) return;
  if (state.roomUi.pendingPlacementAdd
      && ['editor-tool', 'palette-asset', 'close-preview-asset', 'placement-select', 'connector-select'].includes(action)) {
    showToast('A placement is not yet confirmed. Choose its original cell again before changing placement tools, assets, or selections.'); return;
  }
  const variant = displayedRoomVariant();
  if (action === 'show-findings') {
    state.roomUi.dockPanel = 'check'; renderWorkspace({ preserveRoomDraft: true });
    requestAnimationFrame(() => elements['workspace-content'].querySelector('.room-findings')?.scrollIntoView({ block: 'nearest' }));
    return;
  }
  if (action === 'editor-tool') {
    const tool = control.dataset.editorTool;
    state.roomUi.activeTool = tool; state.roomUi.dockPanel = 'tool'; clearRoomPaletteAsset(); state.roomUi.selectedPlacementId = null;
    state.roomUi.placementHover = null; state.roomUi.placementGesture = null; state.roomUi.placementRotation = 0;
    renderWorkspace({ preserveRoomDraft: true, preserveRoomCanvas: true }); updateRoomPlacementGhostDom(); settleRoomEditorControlFocus(`room-tool-${tool}`); return;
  }
  if (action === 'editor-panel') {
    const panel = control.dataset.editorPanel;
    state.roomUi.dockPanel = panel; renderWorkspace({ preserveRoomDraft: true, preserveRoomCanvas: true }); settleRoomEditorControlFocus(`room-panel-${panel}`); return;
  }
  if (action === 'zoom') { state.roomUi.zoom = control.dataset.roomZoom; renderWorkspace({ preserveRoomDraft: true }); return; }
  if (action === 'palette-asset') {
    const asset = currentAssetLibrary().assets.find(({ assetId }) => assetId === control.dataset.paletteAssetId);
    state.roomUi.placementHover = null;
    const previewReady = control.querySelector('.asset-preview.ready')?.dataset.previewState === 'READY';
    if (!asset || variant?.lifecycle !== 'DRAFT' || !previewReady) {
      clearRoomPaletteAsset();
      if (asset) state.roomUi.previewAssetId = asset.assetId;
      showToast(variant?.lifecycle !== 'DRAFT'
        ? `${variant?.lifecycle ?? 'This'} room version is read-only.`
        : 'Wait for the exact image preview to load, then choose the asset again.');
      renderWorkspace({ preserveRoomDraft: true }); return;
    }
    armRoomPaletteAsset(asset); state.roomUi.previewAssetId = asset.assetId;
    const previewRotation = state.assetUi.previewRotations[`room:${asset.assetId}`] ?? 0;
    state.roomUi.placementRotation = asset.metadata?.rotationPolicy === 'cardinal' ? previewRotation : 0;
    state.roomUi.selectedPlacementId = null; state.roomUi.selectedConnectorId = null; renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (action === 'close-preview-asset') {
    state.roomUi.previewAssetId = null; clearRoomPaletteAsset();
    state.roomUi.placementHover = null; state.roomUi.placementRotation = 0; renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (action === 'rotate-placement-ghost') {
    const asset = exactSelectedRoomPaletteAsset();
    if (!asset) return;
    state.roomUi.placementRotation = asset.metadata?.rotationPolicy === 'cardinal'
      ? (state.roomUi.placementRotation + 90) % 360 : 0;
    renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (action === 'shape-reset' && variant) {
    if (state.roomUi.shapeDraft?.dirty && !window.confirm('Discard the unsaved shape changes and reload the saved room version?')) return;
    state.roomUi.shapeDraft = null; state.roomUi.shapeConflict = null; state.roomUi.lastShapeEdit = 'Saved shape reloaded.'; roomShapeDraft(variant); renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (action === 'placement-select') {
    if (state.roomUi.suppressCanvasClick && control.closest('[data-room-board]')) return;
    if (state.roomUi.activeTool === 'CLEAR' && control.closest('[data-room-board]')) {
      const placement = variant?.placements.find(({ placementId }) => placementId === control.dataset.placementId);
      if (!placement || state.roomMutationPending) return;
      await removeRoomPlacement(placement); return;
    }
    if (state.roomUi.activeTool !== 'SELECT' && control.closest('[data-room-board]')) return;
    state.roomUi.selectedPlacementId = control.dataset.placementId; clearRoomPaletteAsset(); state.roomUi.selectedConnectorId = null;
    state.roomUi.selectedFinding = null; state.roomUi.placementHover = null; state.roomUi.placementRotation = 0;
    // A selected canvas object should expose its move and rotate controls,
    // even if the room opened on Purpose & settings. Keep the existing draft.
    if (state.roomUi.activeTool === 'SELECT' && state.roomUi.dockPanel !== 'tool') {
      state.roomUi.dockPanel = 'tool';
      renderWorkspace({ preserveRoomDraft: true });
      return;
    }
    if (roomMoveTools.hasPending()) renderRoomMoveDisplay(); else renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (action === 'connector-select') { state.roomUi.selectedConnectorId = control.dataset.connectorId; state.roomUi.selectedPlacementId = null; state.roomUi.selectedFinding = null; clearRoomPaletteAsset(); renderWorkspace({ preserveRoomDraft: true }); return; }
  if (action === 'finding') {
    const finding = variant?.findings.find(({ findingId }) => findingId === control.dataset.findingId);
    if (!finding) { showToast('ROOM_FINDING_STALE: The selected saved finding is no longer present.'); return; }
    selectRoomFinding(variant, finding);
    renderWorkspace({ preserveRoomDraft: true }); return;
  }
  if (!variant || !state.project || (state.roomMutationPending && !roomMoveTools.canInput()) || !roomPinnedAssetsReady(variant)) return;
  const projectId = state.project.projectId; const basePath = `/api/projects/${encodeURIComponent(projectId)}/rooms/${encodeURIComponent(variant.roomVariantId)}`;
  if (action === 'shape-save') {
    const draft = roomShapeDraft(variant); if (!draft?.dirty || state.roomUi.shapeConflict) return;
    if (!window.confirm(`Save the complete shape with ${draft.voidCells.length} outside and ${draft.blockedCells.length} blocked cells as a new room version?`)) return;
    await executeRoomMutation({
      operation: 'room-shape-set', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/shape`,
      body: { expectedRoomVariantVersion: variant.version, voidCells: draft.voidCells, blockedCells: draft.blockedCells },
      successMessage: 'Room shape saved as a new immutable version.', onBeforeReload: () => { draft.dirty = false; },
    });
    return;
  }
  if (action === 'cell') {
    if (state.roomUi.suppressCanvasClick) return;
    const anchor = { x: Number(control.dataset.x), y: Number(control.dataset.y) };
    if (state.roomUi.activeTool.startsWith('PAINT_')) {
      const draft = roomShapeDraft(variant); if (variant.lifecycle !== 'DRAFT' || state.roomUi.shapeConflict) return;
      const targetKind = { PAINT_ROOM: 'ROOM', PAINT_VOID: 'VOID', PAINT_BLOCKED: 'BLOCKED' }[state.roomUi.activeTool];
      if (roomCellKind(variant, anchor.x, anchor.y) === targetKind) {
        state.roomUi.lastShapeEdit = `Cell ${anchor.x},${anchor.y} is already ${targetKind === 'ROOM' ? 'room floor' : targetKind === 'VOID' ? 'outside room' : 'blocked in room'}.`;
        renderWorkspace({ preserveRoomDraft: true }); return;
      }
      const key = `${anchor.x},${anchor.y}`;
      draft.voidCells = draft.voidCells.filter((cell) => `${cell.x},${cell.y}` !== key);
      draft.blockedCells = draft.blockedCells.filter((cell) => `${cell.x},${cell.y}` !== key);
      if (targetKind === 'VOID') draft.voidCells.push(anchor);
      if (targetKind === 'BLOCKED') draft.blockedCells.push(anchor);
      draft.voidCells.sort((left, right) => left.y - right.y || left.x - right.x);
      draft.blockedCells.sort((left, right) => left.y - right.y || left.x - right.x);
      draft.dirty = roomShapeDraftChanged(variant, draft); state.roomUi.lastShapeEdit = `Cell ${anchor.x},${anchor.y} painted ${targetKind === 'ROOM' ? 'room floor' : targetKind === 'VOID' ? 'outside room' : 'blocked in room'}.`;
      roomMoveTools.apply('room-shape-set', { voidCells: draft.voidCells, blockedCells: draft.blockedCells }); return;
    }
    if (variant.lifecycle !== 'DRAFT') { showToast(`${variant.lifecycle} room versions are read-only.`); return; }
    if (control.dataset.cellKind !== 'ROOM') { showToast('Choose an ordinary room cell for placement. Outside and blocked cells cannot hold this content.'); return; }
    if (state.roomUi.activeTool === 'SELECT' && state.roomUi.selectedPlacementId) {
      const placement = variant.placements.find(({ placementId }) => placementId === state.roomUi.selectedPlacementId); if (!placement) return;
      await moveRoomPlacement(placement, anchor, placement.rotation); return;
    }
    const pending = state.roomUi.pendingPlacementAdd;
    const asset = exactSelectedRoomPaletteAsset() ?? exactPendingRoomPlacementAsset(); if (!asset) return;
    await addRoomPlacement(asset, anchor, pending?.rotation ?? state.roomUi.placementRotation);
    return;
  }
  if (['move-placement', 'rotate-placement'].includes(action)) {
    const placement = variant.placements.find(({ placementId }) => placementId === control.dataset.placementId); if (!placement) return;
    const anchor = action === 'move-placement' ? { x: placement.anchor.x + Number(control.dataset.dx), y: placement.anchor.y + Number(control.dataset.dy) } : placement.anchor;
    const rotation = action === 'rotate-placement' ? (placement.rotation + 90) % 360 : placement.rotation;
    await moveRoomPlacement(placement, anchor, rotation); return;
  }
  if (action === 'remove-placement') {
    const placement = variant.placements.find(({ placementId }) => placementId === control.dataset.placementId); if (!placement) return;
    await removeRoomPlacement(placement); return;
  }
  if (action === 'remove-connector') {
    if (!window.confirm(`Remove connector ${control.dataset.connectorId}?`)) return;
    await executeRoomMutation({ operation: 'room-connectors-set', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/connectors`, body: { expectedRoomVariantVersion: variant.version, connectors: variant.connectors.filter(({ connectorId }) => connectorId !== control.dataset.connectorId) }, successMessage: 'Connector removed in a new room version.' }); return;
  }
  if (action === 'warning-save') {
    const acceptedWarningFindingIds = [...elements['workspace-content'].querySelectorAll('[data-room-warning]:checked')].map((input) => input.dataset.roomWarning);
    await executeRoomMutation({ operation: 'room-warning-save', target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/warning-dispositions`, body: { expectedRoomVariantVersion: variant.version, acceptedWarningFindingIds }, successMessage: 'Current warning dispositions saved.' }); return;
  }
  if (['validate', 'finalize', 'fork'].includes(action)) {
    const messages = { validate: 'Validate this DRAFT as a new immutable version?', finalize: 'Finalize this VALIDATED room? Further edits require an explicit fork.', fork: 'Fork this FINAL room into a new editable DRAFT version?' };
    if (!window.confirm(messages[action])) return;
    await executeRoomMutation({ operation: `room-${action}`, target: `${variant.roomVariantId}:${variant.version}`, path: `${basePath}/${action}`, body: { expectedRoomVariantVersion: variant.version, confirm: true }, successMessage: action === 'fork' ? 'FINAL room forked to a new DRAFT version.' : `Room ${action} complete.` }); return;
  }
  if (action === 'proposal-decide') {
    const proposal = currentRoomLibrary().proposals.find(({ proposalId }) => proposalId === control.dataset.proposalId);
    if (!proposal || proposal.state !== 'PENDING' || state.roomUi.conflict?.proposalId === proposal.proposalId) { showToast('ROOM_PROPOSAL_CONTEXT_CHANGED: Reload before deciding.'); return; }
    const decisions = [];
    for (const item of proposal.items) {
      const draft = roomProposalDraft(proposal, item); const reason = draft.reason.trim();
      if (draft.disposition === 'REJECTED' && !reason) { showToast(`A rejection reason is required for ${item.itemId}.`); return; }
      decisions.push({ itemId: item.itemId, disposition: draft.disposition, reason: draft.disposition === 'REJECTED' ? reason : null });
    }
    if (!window.confirm(`Record a complete ${decisions.length}-item owner decision?`)) return;
    const success = await executeRoomMutation({ operation: 'room-proposal-decision', target: proposal.proposalId, path: `/api/projects/${encodeURIComponent(projectId)}/room-proposals/${encodeURIComponent(proposal.proposalId)}/decision`, body: { expectedProposalVersion: proposal.proposalVersion, decisions, confirm: true }, successMessage: 'Complete room proposal decision recorded.' });
    if (success) { delete state.roomUi.decisionDrafts[proposal.proposalId]; state.roomUi.dirty = false; state.roomUi.conflict = null; } return;
  }
  if (action === 'proposal-apply') {
    const proposal = currentRoomLibrary().proposals.find(({ proposalId }) => proposalId === control.dataset.proposalId); if (!proposal || proposal.state !== 'DECIDED') return;
    const accepted = proposal.items.filter((item) => item.decision?.disposition === 'ACCEPTED').length;
    if (!window.confirm(`Atomically apply exactly ${accepted} accepted placement change(s)?`)) return;
    await executeRoomMutation({ operation: 'room-proposal-apply', target: proposal.proposalId, path: `/api/projects/${encodeURIComponent(projectId)}/room-proposals/${encodeURIComponent(proposal.proposalId)}/apply`, body: { expectedProposalVersion: proposal.proposalVersion, confirm: true }, successMessage: `Applied ${accepted} accepted room placement change(s) atomically.` });
  }
});

async function executeTaskRequest(path, body, successMessage) {
  if (!state.project || !state.agentAccessCsrf || state.taskMutationPending) return null;
  const projectId = state.project.projectId;
  state.taskMutationPending = true; updateMutationControls();
  try {
    const result = await api(path, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify(body),
    });
    await loadProject(projectId, { preserveWorkspaceIfUnchanged: true });
    showToast(successMessage); return result;
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`); return null;
  } finally {
    const preserveTaskComposer = hasLiveTaskComposer();
    state.taskMutationPending = false; updateMutationControls();
    if (!preserveTaskComposer) renderWorkspace({
      preserveTaskContext: state.workspace === 'tasks' && state.taskUi.view === 'detail',
    });
  }
}

elements['workspace-content'].addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-task-form="create"]');
  if (!form || state.workspace !== 'tasks') return;
  event.preventDefault();
  const data = new FormData(form); const projectId = state.project?.projectId; if (!projectId) return;
  const capabilities = ['project.read', ...form.querySelectorAll('input[name="capability"]:checked:not(:disabled)')].map((entry) => (
    typeof entry === 'string' ? entry : entry.value
  ));
  const autoAccept = data.get('autoAccept') === 'on';
  const token = crypto.randomUUID();
  const result = await executeTaskRequest(`/api/projects/${encodeURIComponent(projectId)}/tasks`, {
    task: {
      taskId: `task.ui.${token}`,
      branchId: `branch.task.ui.${token}`,
      agentId: String(data.get('agentId')),
      title: String(data.get('title')),
      objective: String(data.get('objective')),
      capabilities,
      objectScopes: [{ kind: 'project', id: projectId }],
      budget: { maxCommands: Number(data.get('maxCommands')), maxJobs: 0, maxArtifactBytes: 0, maxCostCents: 0 },
      expiresAt: new Date(Date.now() + (Number(data.get('expiryHours')) * 60 * 60 * 1000)).toISOString(),
      autoAcceptPolicy: autoAccept
        ? { enabled: true, allowedCommandTypes: ['room.variant.intent.set'], maxChanges: 2 }
        : { enabled: false, allowedCommandTypes: [], maxChanges: 0 },
    },
  }, 'Task created. The agent can only work within the limits you selected.');
  if (result?.task?.taskId) {
    await openTaskDetailWithAdoption(result.task.taskId);
  }
});

elements['workspace-content'].addEventListener('click', async (event) => {
  const control = event.target.closest('[data-task-control]');
  if (!control || state.workspace !== 'tasks' || !state.project) return;
  const action = control.dataset.taskControl;
  if (action === 'open-create') { taskSelectionGeneration += 1; state.taskUi.view = 'create'; state.taskUi.selectedTaskId = null; cancelTaskAdoptionLoad({ clearState: true }); state.taskDomState = null; renderWorkspace(); return; }
  if (action === 'back-to-list') { taskSelectionGeneration += 1; state.taskUi.view = 'list'; state.taskUi.selectedTaskId = null; cancelTaskAdoptionLoad({ clearState: true }); state.taskDomState = null; renderWorkspace(); return; }
  if (action === 'select') {
    await openTaskDetailWithAdoption(control.dataset.taskId);
    return;
  }
  const entry = state.tasks.find(({ task }) => task.taskId === state.taskUi.selectedTaskId);
  if (!entry) return;
  const projectId = state.project.projectId; const taskId = entry.task.taskId;
  const taskBase = `/api/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}`;
  if (['pause', 'resume', 'cancel', 'reject'].includes(action)) {
    if (action === 'cancel' && !window.confirm('Cancel this task? The assigned agent will no longer be able to change it, but its previous work and history will remain available.')) return;
    if (action === 'reject' && !window.confirm('End this task without adding its changes? The assigned agent will no longer be able to change it. The task history remains available.')) return;
    await executeTaskRequest(`${taskBase}/${action}`, { reason: action === 'pause' ? 'Paused from the human task workspace.' : `${action} from the human task workspace.` }, action === 'resume' ? 'Further work is allowed. Studio does not start an agent.' : `Task ${action} recorded.`); return;
  }
  if (action === 'submit-review') {
    await executeTaskRequest(`${taskBase}/submit-review`, { reviewId: `review.${taskId}.${crypto.randomUUID().slice(0, 8)}` }, 'The task result is waiting for review.'); return;
  }
  if (action === 'decide') {
    const reviewRoot = elements['workspace-content'].querySelector('[data-task-review-context]');
    const renderedReview = JSON.parse(reviewRoot?.dataset.taskReviewContext ?? 'null');
    if (!renderedReview || renderedReview.reviewId !== entry.review?.reviewId
        || renderedReview.reviewVersion !== entry.review?.reviewVersion) {
      showToast('This review changed. Reload it before saving feedback.'); return;
    }
    const summaryField = reviewRoot.querySelector('[data-task-feedback-summary]');
    const feedbackSummary = summaryField?.value.trim() ?? '';
    const reasons = new Map([...reviewRoot.querySelectorAll('[data-task-review-reason]')]
      .map((field) => [field.dataset.taskReviewReason, field.value.trim() || null]));
    const decisions = [...reviewRoot.querySelectorAll('[data-task-review-disposition]')]
      .filter((select) => select.value !== 'AUTO_ACCEPTED_BY_POLICY' && select.value !== 'PENDING')
      .map((select) => ({ changeId: select.dataset.taskReviewDisposition, disposition: select.value, reason: reasons.get(select.dataset.taskReviewDisposition) ?? null }));
    const undecided = [...elements['workspace-content'].querySelectorAll('[data-task-review-disposition]')]
      .some((select) => select.value === 'PENDING');
    if (undecided) { showToast('Every non-policy change needs an accept, reject, or request-changes decision.'); return; }
    if (decisions.some(({ disposition }) => disposition === 'CHANGES_REQUESTED') && !feedbackSummary) {
      showToast('Explain the changes you want in Feedback summary.'); summaryField?.focus(); return;
    }
    if (feedbackSummary.length > 4000 || decisions.some(({ reason }) => (reason?.length ?? 0) > 2000)) {
      showToast('Use at most 4,000 characters for the summary and 2,000 for each comment.'); return;
    }
    if (!decisions.length || !window.confirm(`Save your decision for ${decisions.length} proposed change(s)?`)) return;
    await executeTaskRequest(`${taskBase}/reviews/${encodeURIComponent(entry.review.reviewId)}/decide`, { decisions, confirm: true, expectedReviewVersion: renderedReview.reviewVersion, ...(feedbackSummary ? { feedbackSummary } : {}) }, 'Your review decisions were saved.'); return;
  }
  if (action === 'merge') {
    const blockedReason = taskMergeBlockedReason(entry.review);
    if (blockedReason) { showToast(blockedReason); return; }
    if (!window.confirm('Add the accepted changes to the project and complete this task? The assigned agent will no longer be able to make changes for this task.')) return;
    await executeTaskRequest(`${taskBase}/reviews/${encodeURIComponent(entry.review.reviewId)}/merge`, { mergeId: `merge.${taskId}`, confirm: true }, 'Accepted changes added to the project. The task is complete and the agent can no longer change it.'); return;
  }
  if (action === 'revert') {
    if (!window.confirm('Undo the project changes from this completed task? The original task and review will remain in the history.')) return;
    await executeTaskRequest(`/api/projects/${encodeURIComponent(projectId)}/task-merges/${encodeURIComponent(entry.review.mergeId)}/revert`, { revertId: `revert.${entry.review.mergeId}`, confirm: true }, 'The task changes were undone. The original task and review remain in the history.');
  }
});

elements['workspace-content'].addEventListener('click', (event) => {
  const open = event.target.closest('[data-overview-open]');
  if (!open || state.workspace !== 'overview' || !state.project) return;
  if (state.sourceMutationPending || state.assetMutationPending || state.roomMutationPending
      || state.taskMutationPending || state.backupMutationPending) return;
  if (open.dataset.overviewOpen === 'tasks') {
    state.taskUi.view = 'list'; state.taskUi.selectedTaskId = null; state.taskAdoption = null;
    cancelPinnedAssetsOnWorkspaceExit('tasks');
    state.workspace = 'tasks'; location.hash = state.workspace; renderWorkspace(); void publishVisualEvidence(); return;
  }
  if (open.dataset.overviewOpen !== 'room-findings') return;
  if (state.roomUi.pendingPlacementAdd && state.roomUi.selectedRoomVariantId !== open.dataset.roomVariantId) {
    showToast('A placement is not yet confirmed. Choose its original cell again before switching rooms.'); return;
  }
  cancelRoomPreviewLoad(); state.roomUi.view = 'editor';
  state.roomNavigation.route = 'editor'; state.roomNavigation.tab = 'rooms'; state.roomNavigation.creation = null; state.roomNavigation.origin = null;
  state.roomUi.selectedRoomVariantId = open.dataset.roomVariantId;
  state.roomUi.dockPanel = 'check'; state.roomUi.selectedPlacementId = null; state.roomUi.selectedConnectorId = null;
  state.roomUi.selectedFinding = null; clearRoomPaletteAsset(); state.roomUi.previewAssetId = null;
  const { variant } = currentRoomVariant();
  const finding = variant?.findings.find(({ findingId }) => findingId === open.dataset.findingId) ?? null;
  const focusKey = finding ? selectRoomFinding(variant, finding) : null;
  state.workspace = 'rooms'; location.hash = state.workspace; renderWorkspace();
  requestAnimationFrame(() => {
    const target = focusKey ? [...elements['workspace-content'].querySelectorAll('[data-room-focus-key]')]
      .find((candidate) => candidate.dataset.roomFocusKey === focusKey) : null;
    (target ?? elements['workspace-content'].querySelector('.room-findings'))?.scrollIntoView({ block: 'nearest' });
    target?.focus({ preventScroll: true });
  });
  void publishVisualEvidence();
});

elements['workspace-nav'].addEventListener('click', (event) => {
  const link = event.target.closest('[data-workspace]');
  if (!link) return;
  if (state.sourceMutationPending || state.assetMutationPending || state.roomMutationPending
      || state.taskMutationPending || state.backupMutationPending) { event.preventDefault(); return; }
  if (link.dataset.workspace !== state.workspace && !mayAbandonAssetAuthoring()) { event.preventDefault(); return; }
  if (state.workspace === 'rooms' && !mayLeaveRoomNavigation(() => link.click())) { event.preventDefault(); return; }
  if (state.workspace === 'rooms') state.roomNavigation.creation = null;
  if (link.dataset.workspace === 'rooms') {
    state.roomNavigation.route = state.roomUi.pendingPlacementAdd || state.roomUi.shapeDraft?.dirty || state.roomUi.dirty ? 'editor' : 'list';
    state.roomNavigation.origin = null;
  }
  if (state.workspace === 'tasks' && link.dataset.workspace !== 'tasks') {
    taskSelectionGeneration += 1;
    cancelTaskAdoptionLoad({ channel: 'selection' });
  }
  if (state.workspace === 'backups' && link.dataset.workspace !== 'backups') cancelBackupLoad();
  cancelPinnedAssetsOnWorkspaceExit(link.dataset.workspace);
  state.workspace = link.dataset.workspace; location.hash = state.workspace; renderWorkspace();
  if (state.workspace === 'tasks' && state.taskUi.view === 'detail') void loadSelectedTaskAdoption();
  if (state.workspace === 'backups') void loadBackupOverview();
  void publishVisualEvidence();
});
elements['project-select'].addEventListener('change', () => {
  if (roomMoveTools.hasPending()) { elements['project-select'].value = state.project?.projectId ?? ''; showToast('Save or discard all Room changes before switching projects.'); return; }
  if (state.cutterPending || state.sourceMutationPending || state.assetMutationPending
      || state.roomMutationPending || state.taskMutationPending || state.backupMutationPending) {
    elements['project-select'].value = state.project?.projectId ?? '';
    return;
  }
  if (state.roomUi.pendingPlacementAdd) {
    elements['project-select'].value = state.project?.projectId ?? '';
    showToast('A placement is not yet confirmed. Choose its original cell again before switching projects.'); return;
  }
  void loadProject(elements['project-select'].value);
});
elements['refresh-button'].addEventListener('click', () => {
  if (!state.cutterPending && !state.sourceMutationPending && !state.assetMutationPending
      && !state.roomMutationPending && !state.taskMutationPending && !state.backupMutationPending) {
    void refresh({ passive: true });
  }
});
elements['agent-access-select'].addEventListener('change', () => {
  if (roomMoveTools.hasPending()) { renderAgentAccess(); showToast('Save or discard Room changes before changing agent access.'); return; }
  if (state.sourceMutationPending) return;
  const mode = elements['agent-access-select'].value;
  if (mode === 'custom' || mode === 'propose_draft') {
    requestAgentAccess(mode);
    return;
  }
  const currentMode = state.agentAccess?.mode ?? 'off';
  const broader = mode !== 'off' && mode !== currentMode;
  const preset = state.agentAccess?.presets?.[mode];
  const presetDetails = preset
    ? `\nScopes: ${preset.scopes.join(', ')}\nBranch: ${preset.branchId || 'none'}\nObjects: ${preset.objectScopes.map((scope) => `${scope.kind}:${scope.id}`).join(', ')}\nCommand budget: ${preset.budget.maxCommands}\nExpires: ${new Date(preset.expiresAt).toLocaleString()}`
    : '';
  const confirmed = !broader || window.confirm(
    `Replace Agent access “${currentMode.replaceAll('_', ' ')}” with “${mode.replaceAll('_', ' ')}”?\n\n`
    + `The service resolved the following immutable grant:${presetDetails}\n\nPublish is never included.`,
  );
  if (!confirmed) {
    renderAgentAccess();
    return;
  }
  requestAgentAccess(mode, { confirmBroaderAccess: broader });
});
elements['agent-access-state'].addEventListener('click', () => {
  setAgentAccessPanel(elements['agent-access-panel'].hidden);
});
elements['agent-access-close'].addEventListener('click', () => {
  setAgentAccessPanel(false);
  elements['agent-access-state'].focus();
});
document.addEventListener('keydown', (event) => {
  if (cutterDrag) return;
  if (event.key !== 'Escape' || elements['agent-access-panel'].hidden) return;
  setAgentAccessPanel(false);
  elements['agent-access-state'].focus();
});
document.addEventListener('click', (event) => {
  if (elements['agent-access-panel'].hidden || event.target.closest('.agent-access-control')) return;
  setAgentAccessPanel(false);
});
elements['agent-access-retry'].addEventListener('click', () => {
  if (!state.sourceMutationPending && state.pendingAgentAccess) {
    requestAgentAccess(state.pendingAgentAccess.mode, state.pendingAgentAccess);
  }
});
elements['agent-launcher-show'].addEventListener('click', () => {
  if (state.sourceMutationPending) return;
  state.showMcpLauncherConfig = !state.showMcpLauncherConfig;
  renderAgentAccess(); setAgentAccessPanel(true);
});
elements['agent-pending-list'].addEventListener('click', async (event) => {
  const button = event.target.closest('[data-approve-pending-host]');
  if (!button || !state.project || !state.agentAccessCsrf || state.sourceMutationPending) return;
  if (!window.confirm(`Authorize the waiting MCP host with verification code ${button.dataset.verificationCode}?`)) return;
  button.disabled = true;
  try {
    const response = await api(`/api/projects/${encodeURIComponent(state.project.projectId)}/agent-access/bindings`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify({
        pendingHostId: button.dataset.approvePendingHost,
        confirm: true,
        idempotencyKey: crypto.randomUUID(),
      }),
    });
    await loadProject(state.project.projectId);
    setAgentAccessPanel(true);
    showToast(response.idempotentReplay ? 'Original MCP host approval returned.' : 'MCP host authorized.');
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    await loadProject(state.project.projectId);
  }
});
elements['agent-binding-list'].addEventListener('click', async (event) => {
  const button = event.target.closest('[data-revoke-binding]');
  if (!button || !state.project || !state.agentAccessCsrf || state.sourceMutationPending) return;
  if (!window.confirm('Revoke this MCP connection? Its credential will stop working immediately.')) return;
  button.disabled = true;
  try {
    await api(`/api/projects/${encodeURIComponent(state.project.projectId)}/agent-access/bindings/${encodeURIComponent(button.dataset.revokeBinding)}/revoke`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify({ idempotencyKey: crypto.randomUUID() }),
    });
    await loadProject(state.project.projectId);
    setAgentAccessPanel(true);
    showToast('MCP connection revoked.');
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    await loadProject(state.project.projectId);
  }
});
elements['agent-launcher-copy'].addEventListener('click', async () => {
  if (!state.mcpLauncherConfig) return;
  try {
    await navigator.clipboard.writeText(JSON.stringify(state.mcpLauncherConfig, null, 2));
    showToast('Secret-free MCP host setup copied.');
  } catch {
    showToast('Clipboard access was denied. Select and copy the configuration manually.');
  }
});
elements['workspace-content'].addEventListener('submit', (event) => {
  const form = event.target.closest('[data-cutter-grid-form]'); if (!form) return; event.preventDefault();
  if (!state.project || !state.cutter || state.cutterPending || state.sourceMutationPending) return;
  const source = state.project.snapshot.sources.find(item => item.id === state.cutter.sourceId);
  const info = cutterGridInfo(source, state.cutter.guide);
  if (!info.valid || info.count < 1 || info.count > 64 || info.cells.length !== info.count) { state.cutter.error = 'Choose a grid with 1–64 full cells before replacing cuts.'; syncCurrentCutterCanvas(); return; }
  const rectangles = info.cells.map((cell, index) => ({ rectangleId: `rect.grid.${crypto.randomUUID()}`, x: cell.x, y: cell.y, width: cell.width, height: cell.height, included: true, pivot: null, transparentPaddingPolicy: 'preserve_exact_rect', replacesSliceId: null, expectedSliceVersion: null }));
  const issues = cutterEditIssues(rectangles, source);
  if (!issues.canPreview) { state.cutter.error = issues.messages.join(' '); syncCurrentCutterCanvas(); return; }
  state.cutter.gridOpen = false; applyCutterRectangles(rectangles, { selectedIndex: 0 });
});

elements['workspace-content'].addEventListener('change', (event) => {
  const sourceFile = event.target.closest('[data-source-file]');
  if (sourceFile) {
    state.sourceFileChooserActive = false;
    const status = sourceFile.closest('[data-source-intake-form]')?.querySelector('[data-source-status]');
    const selected = sourceFile.files?.[0];
    if (status) status.textContent = selected
      ? `Selected ${selected.name} (${selected.size.toLocaleString()} bytes). Ready to import.`
      : '';
    return;
  }
  if (!state.cutter || state.sourceMutationPending) return;
  const guide = event.target.closest('[data-cutter-guide-field]');
  if (guide) { state.cutter.guide[guide.dataset.cutterGuideField] = Number(guide.value); state.cutter.error = null; syncCurrentCutterCanvas(); return; }
  const zoom = event.target.closest('[data-cutter-zoom]'); if (zoom) return;
  const grid = event.target.closest('[data-cutter-grid-toggle]'); if (grid) { state.cutter.showGrid = grid.checked; syncCurrentCutterCanvas(); return; }
  const snap = event.target.closest('[data-cutter-snap]'); if (snap) { state.cutter.snap = snap.checked; syncCurrentCutterCanvas(); return; }
  const input = event.target.closest('[data-rectangle-index][data-rectangle-field]'); if (!input || state.cutterPending) return;
  const rectangles = structuredClone(state.cutter.rectangles); const rectangle = rectangles[Number(input.dataset.rectangleIndex)]; if (!rectangle) return;
  const field = input.dataset.rectangleField;
  if (field === 'included') { rectangle.included = input.checked; if (!rectangle.included) { rectangle.replacesSliceId = null; rectangle.expectedSliceVersion = null; } }
  else if (field === 'name') { const value = input.value.trim(); if (value) rectangle.name = value; else delete rectangle.name; }
  else if (field === 'replacesSliceId') { const slice = currentCutterAtlas()?.sliceHeads.find(candidate => candidate.sliceId === input.value); rectangle.replacesSliceId = slice?.sliceId ?? null; rectangle.expectedSliceVersion = slice?.version ?? null; }
  else rectangle[field] = Number(input.value);
  applyCutterRectangles(rectangles);
});

elements['workspace-content'].addEventListener('input', event => {
  if (!state.cutter || state.cutterPending || state.sourceMutationPending || cutterDrag) return;
  const zoom = event.target.closest('[data-cutter-zoom]'); if (zoom) { state.cutter.zoom = String(Math.max(.1, Math.min(4, Number(zoom.value) / 100))); syncCurrentCutterCanvas(); return; }
  const guide = event.target.closest('[data-cutter-guide-field]'); if (guide) { state.cutter.guide[guide.dataset.cutterGuideField] = Number(guide.value); state.cutter.error = null; syncCurrentCutterCanvas(); }
});

elements['workspace-content'].addEventListener('click', (event) => {
  if (event.target.closest('[data-source-file]')) state.sourceFileChooserActive = true;
});

elements['workspace-content'].addEventListener('cancel', (event) => {
  if (event.target.closest('[data-source-file]')) state.sourceFileChooserActive = false;
});

window.addEventListener('focus', () => {
  if (!state.sourceFileChooserActive) return;
  setTimeout(() => { state.sourceFileChooserActive = false; }, 1000);
});

elements['workspace-content'].addEventListener('input', (event) => {
  const search = event.target.closest('[data-sources-search]');
  if (!search) return;
  state.sourcesUi.search = search.value;
  rerenderSourcesWorkspace({
    focus: '[data-sources-search]',
    selectionStart: search.selectionStart,
    selectionEnd: search.selectionEnd,
  });
});

elements['workspace-content'].addEventListener('change', (event) => {
  const attention = event.target.closest('[data-sources-attention]');
  if (!attention) return;
  state.sourcesUi.attention = attention.value;
  rerenderSourcesWorkspace({ focus: '[data-sources-attention]' });
});

elements['workspace-content'].addEventListener('click', (event) => {
  if (state.sourceMutationPending || state.cutterPending) return;
  const sourceLink = event.target.closest('[data-view-source]');
  if (sourceLink) {
    state.sourcesUi.tab = 'images'; state.sourcesUi.attention = 'all'; state.sourcesUi.search = sourceLink.dataset.viewSource;
    rerenderSourcesWorkspace({ focus: '[data-sources-search]' }); return;
  }
  const tab = event.target.closest('[data-sources-tab]');
  if (tab) {
    state.sourcesUi.tab = tab.dataset.sourcesTab;
    state.sourcesUi.search = '';
    rerenderSourcesWorkspace({ focus: `[data-sources-tab="${state.sourcesUi.tab}"]` });
    return;
  }
  if (event.target.closest('[data-source-import-toggle]')) {
    state.sourcesUi.importOpen = !state.sourcesUi.importOpen;
    rerenderSourcesWorkspace({ focus: state.sourcesUi.importOpen ? '[data-source-intake-form] [name="sourceId"]' : '[data-source-import-toggle]' });
    return;
  }
});

elements['workspace-content'].addEventListener('click', async (event) => {
  const open = event.target.closest('[data-open-cutter]');
  if (open) {
    if (state.cutterPending || state.sourceMutationPending) return;
    const source = state.project?.snapshot.sources.find((candidate) => candidate.id === open.dataset.openCutter);
    if (source) {
      state.sourcesUi.tab = 'workbench';
      if (open.dataset.showSourceWork) {
        state.sourcesUi.search = source.id; state.sourcesUi.attention = 'all'; rerenderSourcesWorkspace({ focus: '[data-sources-search]' });
      } else openCutter(source, { atlasId: open.dataset.openAtlas, view: open.dataset.openCutterView });
    }
    return;
  }
  if (event.target.closest('[data-close-cutter]')) {
    if (state.cutterPending || state.sourceMutationPending) return;
    if (state.cutter?.dirty && !window.confirm('Leave the cutter and discard unsaved cut changes? Saved cuts stay available.')) return;
    if (state.cutter) state.cutterClosedContext = {
      projectId: state.cutter.projectId, sourceId: state.cutter.sourceId, atlasId: state.cutter.atlasId,
      view: state.cutter.view, x: window.scrollX, y: window.scrollY,
    };
    cancelCutterJobPolling();
    resetCutterScroll();
    state.cutter = null; state.cutterJob = null; state.cutterJobEvents = []; renderWorkspace(); return;
  }
  if (!state.cutter || !state.project || !state.agentAccessCsrf || state.sourceMutationPending) return;
  if (state.cutterPending) return;
  const view = event.target.closest('[data-cutter-view]');
  if (view) { setCutterView(view.dataset.cutterView); renderWorkspace(); return; }
  const output = event.target.closest('[data-cutter-output]');
  if (output) { setCutterView('detail'); state.cutter.outputIndex = Number(output.dataset.cutterOutput); state.cutter.outputKind = output.dataset.cutterOutputKind; renderWorkspace(); return; }
  const selected = event.target.closest('[data-cutter-select]'); if (selected) { state.cutter.selectedIndex = Number(selected.dataset.cutterSelect); renderWorkspace(); return; }
  if (event.target.closest('[data-cutter-grid-close]')) { state.cutter.gridOpen = false; renderWorkspace(); elements['workspace-content'].querySelector('[data-cutter-tool="grid"]')?.focus({ preventScroll: true }); return; }
  const zoom = event.target.closest('[data-cutter-zoom-action]'); if (zoom) { state.cutter.zoom = zoom.dataset.cutterZoomAction; syncCurrentCutterCanvas(); return; }
  const tool = event.target.closest('[data-cutter-tool]');
  if (tool && tool.tagName === 'BUTTON') {
    const name = tool.dataset.cutterTool;
    if (['select', 'draw'].includes(name)) state.cutter.tool = name;
    else if (name === 'grid') state.cutter.gridOpen = !state.cutter.gridOpen;
    else if (name === 'remove') { const rows = state.cutter.rectangles.filter((_, index) => index !== state.cutter.selectedIndex); applyCutterRectangles(rows); return; }
    else if (name === 'undo' || name === 'redo') { const step = cutterHistoryStep(state.cutter.history, state.cutter.rectangles, name); if (step.changed) { state.cutter.history = step.history; applyCutterRectangles(step.rectangles, { record: false }); } return; }
    renderWorkspace(); return;
  }
  if (event.target.closest('[data-add-rectangle]')) {
    const source = state.project.snapshot.sources.find(candidate => candidate.id === state.cutter.sourceId);
    if (state.cutter.rectangles.length >= 64) return;
    const rectangle = { rectangleId: `rect.manual.${crypto.randomUUID()}`, x: 0, y: 0, width: Math.min(64, source.width), height: Math.min(64, source.height), included: true, pivot: null, transparentPaddingPolicy: 'preserve_exact_rect', replacesSliceId: null, expectedSliceVersion: null };
    applyCutterRectangles([...state.cutter.rectangles, rectangle], { selectedIndex: state.cutter.rectangles.length }); return;
  }
  const atlas = currentCutterAtlas();
  const save = event.target.closest('[data-save-atlas]');
  const preview = event.target.closest('[data-preview-atlas]');
  const commit = event.target.closest('[data-commit-atlas]');
  const cancel = event.target.closest('[data-cancel-cutter-job]');
  const retry = event.target.closest('[data-retry-cutter-job]');
  const discard = event.target.closest('[data-discard-cutter-job]');
  if (!save && !preview && !commit && !cancel && !retry && !discard) return;
  if (save || preview) {
    state.cutter.dirty = cutterDefinitionChanged(state.cutter, state.cutter.savedDefinition);
    const source = state.project.snapshot.sources.find(item => item.id === state.cutter.sourceId);
    const availability = cutterActionState({ cutter: state.cutter, source, atlas, pending: state.cutterPending, job: state.cutterJob });
    const reason = save ? availability.saveReason : availability.generateReason;
    if (reason) { showToast(reason); return; }
  }
  const operationProjectId = state.project.projectId;
  const operationRevision = state.project.revision;
  const operationAtlasId = state.cutter.atlasId;
  const operationCutter = state.cutter;
  const operationCsrf = state.agentAccessCsrf;
  const operationJobId = state.cutterJob?.jobId ?? null;
  const operationJobAttempt = state.cutterJob?.attempt ?? null;
  const operationStillCurrent = () => state.project?.projectId === operationProjectId
    && state.cutter === operationCutter && state.cutter?.atlasId === operationAtlasId;
  const acceptJobMutationResponse = (response) => {
    const mutationAtlas = currentCutterAtlas();
    if (response?.projectId !== operationProjectId || response.job?.jobId !== operationJobId
        || response.job?.atlasId !== operationAtlasId
        || response.job?.sourceId !== operationCutter.sourceId
        || mutationAtlas?.sourceId !== operationCutter.sourceId
        || mutationAtlas?.latestPreviewJobId !== operationJobId) {
      cancelCutterJobPolling();
      const error = new Error('The job mutation response does not match the active cutter context.');
      error.code = 'CUTTER_CONTEXT_CHANGED';
      throw error;
    }
    state.cutterJob = response.job;
    state.cutterJobEvents = response.events ?? [];
  };
  setCutterPending(true); renderWorkspace();
  try {
    if (save) {
      const operation = operationCutter.operations.define ??= {
        expectedRevision: operationRevision,
        idempotencyKey: `atlas-define.${crypto.randomUUID()}`,
        sourceId: operationCutter.sourceId,
        name: operationCutter.name,
        expectedAtlasVersion: atlas?.definitionVersion ?? 0,
        rectangles: structuredClone(operationCutter.rectangles),
      };
      const response = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/atlases/${encodeURIComponent(operationAtlasId)}/definition`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      operationCutter.dirty = false; operationCutter.syncedVersion = response.value.definitionVersion;
      operationCutter.savedDefinition = structuredClone({ sourceId: operation.sourceId, name: operation.name, rectangles: operation.rectangles });
      state.cutterJob = null; state.cutterJobEvents = [];
      invalidateCutterOperations();
      await loadProject(operationProjectId); showToast(`Atlas definition v${response.value.definitionVersion} saved.`);
    } else if (preview) {
      const operation = operationCutter.operations.preview ??= {
        expectedRevision: operationRevision,
        idempotencyKey: `atlas-preview.${crypto.randomUUID()}`,
        expectedAtlasVersion: atlas.definitionVersion,
        expectedDefinitionFingerprint: atlas.definitionFingerprint,
        jobId: `job.atlas.${crypto.randomUUID()}`,
      };
      await api(`/api/projects/${encodeURIComponent(operationProjectId)}/atlases/${encodeURIComponent(operationAtlasId)}/preview`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      await loadProject(operationProjectId);
      const loaded = await loadCutterJob(operation.jobId, { throwOnError: true });
      if (!loaded) {
        const error = new Error('The cutter context changed before the queued job could be reconciled.');
        error.code = 'CUTTER_CONTEXT_CHANGED';
        throw error;
      }
      operationCutter.operations.preview = null; operationCutter.operations.commit = null;
      setCutterView('outputs');
      showToast('Exact cut previews are being prepared.');
    } else if (commit) {
      const operation = operationCutter.operations.commit ??= {
        expectedRevision: operationRevision,
        idempotencyKey: `atlas-commit.${crypto.randomUUID()}`,
        expectedAtlasVersion: atlas.definitionVersion,
        expectedDefinitionFingerprint: atlas.definitionFingerprint,
        jobId: operationJobId,
      };
      const response = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/atlases/${encodeURIComponent(operationAtlasId)}/commit`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      state.cutterJob = { ...state.cutterJob, state: 'APPLIED', appliedRevision: response.revision };
      setCutterView('outputs');
      await loadProject(operationProjectId); void loadCutterJob(operationJobId); showToast('Slice heads committed atomically.');
      operationCutter.operations.commit = null;
    } else if (cancel) {
      const operation = operationCutter.operations.cancel ??= {
        operationIdempotencyKey: `job-cancel.${crypto.randomUUID()}`,
      };
      const response = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/jobs/${encodeURIComponent(operationJobId)}/cancel`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      acceptJobMutationResponse(response); operationCutter.operations.cancel = null; renderWorkspace();
      void loadCutterJob(operationJobId); showToast('Cancellation requested.');
    } else if (retry) {
      const operation = operationCutter.operations.retry ??= {
        expectedAttempt: operationJobAttempt,
        operationIdempotencyKey: `job-retry.${crypto.randomUUID()}`,
      };
      const response = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/jobs/${encodeURIComponent(operationJobId)}/retry`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      acceptJobMutationResponse(response); operationCutter.operations.retry = null; renderWorkspace();
      void loadCutterJob(operationJobId); showToast('A new durable attempt was queued.');
    } else if (discard) {
      if (!window.confirm('Discard this unapplied preview job and release its temporary outputs? The job cannot be committed afterward.')) return;
      const operation = operationCutter.operations.discard ??= {
        operationIdempotencyKey: `job-discard.${crypto.randomUUID()}`,
      };
      const response = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/jobs/${encodeURIComponent(operationJobId)}/discard`, {
        method: 'POST', headers: { 'x-numberdroid-studio-csrf': operationCsrf },
        body: JSON.stringify(operation),
      });
      if (!operationStillCurrent()) return;
      acceptJobMutationResponse(response); renderWorkspace();
      await loadProject(operationProjectId); void loadCutterJob(operationJobId);
      operationCutter.operations.discard = null; showToast('Temporary slice previews discarded.');
    }
  } catch (error) {
    if (operationStillCurrent()) operationCutter.error = `${error.code || 'ERROR'}: ${error.message}`;
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    if (state.project?.projectId === operationProjectId) await loadProject(operationProjectId).catch(() => {});
    const pendingJobId = operationCutter.operations.commit?.jobId ?? operationCutter.operations.preview?.jobId ?? operationJobId;
    if (pendingJobId) await loadCutterJob(pendingJobId).catch(() => {});
  } finally {
    setCutterPending(false); renderWorkspace();
  }
});

function cutterSvgPoint(svg, event, inverse = null) {
  if (!svg?.isConnected) return null;
  const matrix = inverse ?? svg.getScreenCTM()?.inverse(); if (!matrix) return null;
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
}

elements['workspace-content'].addEventListener('pointerdown', event => {
  if (event.button !== 0 || !state.cutter || state.cutter.view !== 'edit' || state.cutterPending || state.sourceMutationPending) return;
  const svg = event.target.closest('[data-cutter-overlay]'); if (!svg) return;
  const resize = event.target.closest('[data-cutter-resize]'); const move = event.target.closest('[data-cutter-move]');
  const draw = state.cutter.tool === 'draw'; if (!draw && !resize && !move) return;
  const source = state.project.snapshot.sources.find(item => item.id === state.cutter.sourceId);
  const inverse = svg.getScreenCTM()?.inverse(); const point = cutterSvgPoint(svg, event, inverse); if (!source || !point || !inverse) return;
  const before = structuredClone(state.cutter.rectangles); let index = Number((resize || move)?.dataset.cutterResize ?? move?.dataset.cutterMove); let start = point;
  if (draw) {
    if (before.length >= 64) { state.cutter.error = 'Use at most 64 cuts.'; syncCurrentCutterCanvas(); return; }
    if (state.cutter.snap && !event.altKey) start = { x: cutterSnapCoordinate(point.x, source, state.cutter.guide, 'x'), y: cutterSnapCoordinate(point.y, source, state.cutter.guide, 'y') };
    index = before.length; const original = { rectangleId: `rect.manual.${crypto.randomUUID()}`, x: Math.round(start.x), y: Math.round(start.y), width: 1, height: 1, included: true, pivot: null, transparentPaddingPolicy: 'preserve_exact_rect', replacesSliceId: null, expectedSliceVersion: null };
    state.cutter.rectangles.push(cutterDragRectangle(original, start, start, { mode: 'draw', source }));
  }
  const priorSelectedIndex = state.cutter.selectedIndex;
  state.cutter.selectedIndex = index; state.cutter.error = null;
  const target = draw ? svg : (resize || move);
  cutterDrag = { index, mode: draw ? 'draw' : resize ? resize.dataset.cutterEdge : 'move', svg, inverse, start,
    original: structuredClone(state.cutter.rectangles[index]), before, priorDirty: state.cutter.dirty, priorOperations: structuredClone(state.cutter.operations),
    source: { width: source.width, height: source.height }, guide: structuredClone(state.cutter.guide), snap: state.cutter.snap,
    target, pointerId: event.pointerId, changed: draw, priorSelectedIndex, selectionChanged: priorSelectedIndex !== index, instanceId: state.cutter.instanceId };
  state.cutter.frozenScale = Number(svg.closest('.cutter-canvas').dataset.scale);
  if (draw) markCutterDefinitionDirty();
  syncCurrentCutterCanvas(); target.setPointerCapture?.(event.pointerId); target.focus?.({ preventScroll: true }); event.preventDefault();
});
elements['workspace-content'].addEventListener('pointermove', event => {
  const drag = cutterDrag; if (!drag || event.pointerId !== drag.pointerId || !state.cutter || state.cutterPending || state.sourceMutationPending) return;
  if (!drag.svg.isConnected || !drag.target.isConnected || drag.instanceId !== state.cutter.instanceId) { settleCutterDrag({ type: 'cancel' }); return; }
  const point = cutterSvgPoint(drag.svg, event, drag.inverse); if (!point) return;
  const rectangle = cutterDragRectangle(drag.original, drag.start, point, { mode: drag.mode, source: drag.source, grid: drag.guide, snap: drag.snap, altKey: event.altKey });
  state.cutter.rectangles[drag.index] = rectangle;
  if (['x', 'y', 'width', 'height'].some(key => rectangle[key] !== drag.original[key]) && !drag.changed) { drag.changed = true; markCutterDefinitionDirty(); }
  syncCurrentCutterCanvas();
  for (const control of elements['workspace-content'].querySelectorAll(`[data-rectangle-index="${drag.index}"][data-rectangle-field]`)) {
    const key = control.dataset.rectangleField; if (['x', 'y', 'width', 'height'].includes(key)) control.value = String(rectangle[key]);
  }
});
elements['workspace-content'].addEventListener('pointerup', settleCutterDrag);
elements['workspace-content'].addEventListener('pointercancel', settleCutterDrag);
elements['workspace-content'].addEventListener('lostpointercapture', settleCutterDrag);
elements['workspace-content'].addEventListener('keydown', event => {
  if (!state.cutter || state.cutterPending || state.sourceMutationPending) return;
  if (event.key === 'Escape') {
    if (cutterDrag) { event.preventDefault(); settleCutterDrag({ type: 'cancel' }); return; }
    if (state.cutter.gridOpen) { state.cutter.gridOpen = false; renderWorkspace(); elements['workspace-content'].querySelector('[data-cutter-tool="grid"]')?.focus({ preventScroll: true }); return; }
  }
  const editor = event.target.closest('[data-atlas-cutter]'); if (!editor) return;
  const typing = event.target.matches('input,textarea,select');
  if (!typing && (event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
    const direction = event.key.toLowerCase() === 'y' || event.shiftKey ? 'redo' : 'undo'; const step = cutterHistoryStep(state.cutter.history, state.cutter.rectangles, direction);
    event.preventDefault(); if (step.changed) { state.cutter.history = step.history; applyCutterRectangles(step.rectangles, { record: false }); } return;
  }
  const resize = event.target.closest('[data-cutter-resize]'); const move = event.target.closest('[data-cutter-move]');
  if ((!resize && !move) || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  const index = Number((resize || move).dataset.cutterResize ?? move.dataset.cutterMove); const rectangle = state.cutter.rectangles[index];
  const source = state.project.snapshot.sources.find(item => item.id === state.cutter.sourceId); const step = event.shiftKey ? 10 : 1;
  const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0; const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
  const rows = structuredClone(state.cutter.rectangles); rows[index] = cutterDragRectangle(rectangle, { x: 0, y: 0 }, { x: dx, y: dy }, { mode: resize?.dataset.cutterEdge ?? 'move', source });
  event.preventDefault(); applyCutterRectangles(rows, { selectedIndex: index });
});
elements['workspace-content'].addEventListener('focusin', event => { if (state.cutter?.view === 'edit' && event.target.closest('[data-cutter-main],.rectangle-inspector,.cutter-tool-rail')) state.cutter.lastEditingFocusKey = cutterControlKey(event.target); });
window.addEventListener('resize', () => { if (cutterDrag) state.cutterDeferredRender = true; else syncCurrentCutterCanvas(); });

if (visualFixture) {
  const cutterPointerTrace = [];
  const recordCutterPointerEvent = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    cutterPointerTrace.push({
      sequence: cutterPointerTrace.length + 1,
      type: event.type,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      button: event.button,
      buttons: event.buttons,
      exactProbeTarget: target === window.__cutterDragProbeTarget,
      targetMoveIndex: target?.closest('[data-cutter-move]')?.dataset.cutterMove ?? null,
      targetConnected: target?.isConnected ?? false,
      hasPointerCapture: Boolean(target?.hasPointerCapture?.(event.pointerId)),
    });
    if (cutterPointerTrace.length > 24) cutterPointerTrace.shift();
  };
  for (const type of ['pointerdown', 'gotpointercapture', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    elements['workspace-content'].addEventListener(type, recordCutterPointerEvent);
  }
  window.__numberdroidStudioVisualTest = Object.freeze({
    // Live read for refresh probes; published visual datasets intentionally pin
    // the original fixture observation until publishVisualEvidence runs again.
    currentActivityCount() { return state.activity.length; },
    resetCutterPointerTrace() {
      cutterPointerTrace.length = 0;
      return cutterPointerTrace.length;
    },
    clearCutterPointerTrace() {
      cutterPointerTrace.length = 0;
      return cutterPointerTrace.length;
    },
    forceChangedCutterProjectionRender() {
      if (!state.cutter || !state.cutterJob) return null;
      state.cutterJob = {
        ...state.cutterJob,
        visualFixtureProjectionMarker: (state.cutterJob.visualFixtureProjectionMarker ?? 0) + 1,
      };
      const marker = state.cutterJob.visualFixtureProjectionMarker;
      renderWorkspace({ preserveCutterDraft: true });
      return {
        marker,
        dragActive: Boolean(cutterDrag),
        deferred: state.cutterDeferredRender,
      };
    },
    cutterInteractionState() {
      return {
        dragActive: Boolean(cutterDrag),
        pointerId: cutterDrag?.pointerId ?? null,
        changed: cutterDrag?.changed ?? false,
        targetConnected: cutterDrag?.target?.isConnected ?? false,
        hasPointerCapture: Boolean(cutterDrag?.target?.hasPointerCapture?.(cutterDrag.pointerId)),
        deferred: state.cutterDeferredRender,
        dirty: state.cutter?.dirty ?? null,
        marker: state.cutterJob?.visualFixtureProjectionMarker ?? null,
        pointerTrace: cutterPointerTrace.slice(),
      };
    },
    roomPreviewActivationState() {
      return {
        workspace: state.workspace,
        view: state.roomUi.view,
        roomMutationPending: state.roomMutationPending,
        pendingPlacementAdd: Boolean(state.roomUi.pendingPlacementAdd),
        cutterDragActive: Boolean(cutterDrag),
        cutterDeferredRender: state.cutterDeferredRender,
        previewStatus: state.roomUi.preview.status,
      };
    },
    roomEditorDraftState() {
      const saved = currentRoomVariant().variant;
      return { state: roomMoveTools.getState(), saved: structuredClone(saved), displayed: structuredClone(roomMoveTools.project(saved)) };
    },
    roomSurfacePlanState() {
      return structuredClone(roomSurfaceTools.getState());
    },
    roomDirectManipulationState() {
      return {
        gestureActive: Boolean(state.roomUi.placementGesture),
        gesturePointerId: state.roomUi.placementGesture?.pointerId ?? null,
        gestureRotation: state.roomUi.placementGesture?.rotation ?? null,
        pendingPlacementAdd: state.roomUi.pendingPlacementAdd ? structuredClone(state.roomUi.pendingPlacementAdd) : null,
        selectedPlacementId: state.roomUi.selectedPlacementId,
        selectedConnectorId: state.roomUi.selectedConnectorId,
        selectedPaletteAssetId: state.roomUi.selectedPaletteAssetId,
        selectedPaletteAssetPin: state.roomUi.selectedPaletteAssetPin ? structuredClone(state.roomUi.selectedPaletteAssetPin) : null,
        placementRotation: state.roomUi.placementRotation,
        placementHover: state.roomUi.placementHover ? { ...state.roomUi.placementHover } : null,
        projectRevision: state.project?.revision ?? null,
        roomVersion: currentRoomVariant().variant?.version ?? null,
        suppressCanvasClick: state.roomUi.suppressCanvasClick,
      };
    },
    async roomPlacementVisualRotationEvidence(assetId = 'asset.transfer-apparatus-cp45') {
      const asset = currentAssetLibrary().assets.find((candidate) => candidate.assetId === assetId);
      if (!asset) return null;
      const results = [];
      const host = document.createElement('div'); host.className = 'room-placement';
      host.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none;--room-cell:80px;';
      document.body.append(host);
      try {
        for (const rotation of [0, 90, 180, 270]) {
          const span = roomAssetSpan(asset, rotation);
          host.style.width = `${span.width * 80}px`; host.style.height = `${span.height * 80}px`;
          const visual = roomPlacementVisual(asset, rotation); host.replaceChildren(visual);
          const image = visual.querySelector('img');
          if (image && !image.complete) {
            await new Promise((resolveImage) => {
              const timeout = setTimeout(resolveImage, 5_000);
              const settle = () => { clearTimeout(timeout); resolveImage(); };
              image.addEventListener('load', settle, { once: true });
              image.addEventListener('error', settle, { once: true });
            });
          }
          await new Promise((resolveFrame) => requestAnimationFrame(resolveFrame));
          const hostRect = host.getBoundingClientRect(); const visualRect = visual.getBoundingClientRect();
          const clip = { left: hostRect.left + host.clientLeft, top: hostRect.top + host.clientTop };
          clip.right = clip.left + host.clientWidth; clip.bottom = clip.top + host.clientHeight;
          results.push({
            rotation,
            transform: getComputedStyle(visual).transform,
            contained: visualRect.left >= clip.left - .5 && visualRect.top >= clip.top - .5
              && visualRect.right <= clip.right + .5 && visualRect.bottom <= clip.bottom + .5,
            host: { width: hostRect.width, height: hostRect.height },
            visual: { width: visualRect.width, height: visualRect.height },
            clip: { width: host.clientWidth, height: host.clientHeight },
          });
        }
      } finally { host.remove(); }
      return results;
    },
    exerciseRoomPlacementPreviewFailure() {
      const asset = exactSelectedRoomPaletteAsset();
      if (!asset) return null;
      state.roomUi.placementHover = { x: 0, y: 0 }; updateRoomPlacementGhostDom();
      const wrapper = document.createElement('section'); wrapper.className = 'room-placement-preview';
      wrapper.dataset.previewKey = `room:${asset.assetId}`; elements['workspace-content'].append(wrapper);
      const armedBefore = exactSelectedRoomPaletteAsset() === asset;
      const ghostBefore = Boolean(elements['workspace-content'].querySelector('.room-placement-ghost'));
      markUsefulPreviewUnavailable(wrapper); wrapper.remove();
      const recoveryGhost = elements['workspace-content'].querySelector('.room-placement-ghost');
      return {
        armedBefore,
        ghostBefore,
        ghostAfter: Boolean(recoveryGhost),
        pendingRecoveryGhost: recoveryGhost?.dataset.pendingRecovery === 'true',
        pendingPlacementAdd: state.roomUi.pendingPlacementAdd ? structuredClone(state.roomUi.pendingPlacementAdd) : null,
        selectedPaletteAssetId: state.roomUi.selectedPaletteAssetId,
        selectedPaletteAssetPin: state.roomUi.selectedPaletteAssetPin,
        placementRotation: state.roomUi.placementRotation,
        boardPlacementEditing: Boolean(elements['workspace-content'].querySelector('[data-room-board][data-asset-placement-editing]')),
        boardPendingRecovery: Boolean(elements['workspace-content'].querySelector('[data-room-board][data-pending-placement-recovery]')),
        message: elements.toast.textContent,
      };
    },
    exerciseRoomPlacementAddRecovery() {
      const { variant } = currentRoomVariant();
      const placement = variant?.placements[0];
      if (!state.project || !variant || !placement) return null;
      state.roomUi.pendingPlacementAdd = {
        ...roomManipulationContext(variant),
        projectRevision: state.project.revision - 1,
        roomVersion: variant.version - 1,
        placementId: placement.placementId,
        assetId: placement.assetId,
        assetVersion: placement.assetVersion,
        metadataVersion: placement.metadataVersion,
        layer: placement.layer,
        anchor: { ...placement.anchor },
        rotation: placement.rotation,
      };
      roomOperationKey('room-placement-add', placement.placementId, state.project.projectId);
      reconcileRoomUi(state.project);
      return {
        pendingPlacementAdd: state.roomUi.pendingPlacementAdd,
        selectedPlacementId: state.roomUi.selectedPlacementId,
        selectedPaletteAssetId: state.roomUi.selectedPaletteAssetId,
        message: elements.toast.textContent,
      };
    },
    exerciseRoomGestureProjectionChange() {
      if (!state.roomUi.placementGesture || !state.project) return null;
      const originalProject = state.project;
      const target = state.roomUi.placementGesture.target;
      const pointerId = state.roomUi.placementGesture.pointerId;
      state.project = { ...originalProject, revision: originalProject.revision + 1 };
      reconcileRoomUi(state.project);
      const changed = {
        gestureActive: Boolean(state.roomUi.placementGesture),
        targetHadCapture: Boolean(target?.hasPointerCapture?.(pointerId)),
        suppressCanvasClick: state.roomUi.suppressCanvasClick,
      };
      state.project = originalProject;
      reconcileRoomUi(state.project);
      renderWorkspace({ preserveRoomDraft: true });
      return changed;
    },
    async exerciseRoomShapeRefresh() {
      if (state.workspace !== 'rooms' || !state.roomUi.activeTool.startsWith('PAINT_')) return null;
      document.querySelector('[data-room-control="editor-tool"][data-editor-tool="PAINT_VOID"]')?.click();
      const draftCell = document.querySelector('.room-cell[data-x="1"][data-y="0"]');
      draftCell?.focus(); draftCell?.click();
      await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
      const before = document.querySelector('.room-cell[data-x="1"][data-y="0"]');
      before?.focus();
      const beforeVoidCount = displayedRoomVariant()?.voidCells?.length ?? 0;
      await loadProject(state.project.projectId, { preserveWorkspaceIfUnchanged: true });
      const after = document.querySelector('.room-cell[data-x="1"][data-y="0"]');
      return {
        beforeVoidCount,
        afterVoidCount: displayedRoomVariant()?.voidCells?.length ?? 0,
        dirty: roomMoveTools.getState().dirty,
        focused: document.activeElement === after,
        sameNode: before === after,
      };
    },
    async exerciseRoomShapeConflict() {
      if (state.workspace !== 'rooms' || !state.roomUi.activeTool.startsWith('PAINT_')) return null;
      document.querySelector('[data-room-control="editor-tool"][data-editor-tool="PAINT_VOID"]')?.click();
      document.querySelector('.room-cell[data-x="1"][data-y="0"]')?.click();
      await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
      const currentVariant = currentRoomVariant().variant;
      const blockedCells = currentVariant.blockedCells?.some(({ x, y }) => x === 2 && y === 2)
        ? [{ x: 1, y: 2 }] : [{ x: 2, y: 2 }];
      const response = await fetch(`/api/projects/${encodeURIComponent(state.project.projectId)}/rooms/${encodeURIComponent(currentVariant.roomVariantId)}/shape`, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
        body: JSON.stringify({
          expectedRevision: state.project.revision,
          idempotencyKey: `visual.4-5.concurrent-shape.${state.project.revision}`,
          expectedRoomVariantVersion: currentVariant.version,
          voidCells: currentVariant.voidCells,
          blockedCells,
        }),
      });
      if (!response.ok) throw new Error(`Concurrent shape mutation failed: ${response.status}`);
      await roomMoveTools.save();
      await publishVisualEvidence();
      return {
        dirty: roomMoveTools.getState().dirty,
        conflict: roomMoveTools.getState().message,
        revision: state.project.revision,
      };
    },
    roomShapeState() {
      const displayed = displayedRoomVariant();
      return {
        dirty: roomMoveTools.getState().dirty,
        conflict: roomMoveTools.getState().message.startsWith('Not saved:') ? roomMoveTools.getState().message : null,
        voidCells: structuredClone(displayed?.voidCells ?? []),
        blockedCells: structuredClone(displayed?.blockedCells ?? []),
      };
    },
    async exerciseRoomCoordinateOverlapRejection() {
      const form = document.querySelector('[data-room-form="shape-coordinates"]');
      const before = structuredClone(displayedRoomVariant()); if (!form || !before) return null;
      const beforeDirty = roomMoveTools.getState().dirty;
      const coordinate = '2,0'; const voidInput = form.elements.voidCells; const blockedInput = form.elements.blockedCells;
      voidInput.value = `${voidInput.value}\n${coordinate}`; blockedInput.value = `${blockedInput.value}\n${coordinate}`;
      form.requestSubmit(); await new Promise((resolveFrame) => requestAnimationFrame(() => requestAnimationFrame(resolveFrame)));
      return {
        arraysUnchanged: JSON.stringify(displayedRoomVariant()?.voidCells) === JSON.stringify(before.voidCells)
          && JSON.stringify(displayedRoomVariant()?.blockedCells) === JSON.stringify(before.blockedCells),
        dirtyUnchanged: roomMoveTools.getState().dirty === beforeDirty,
        message: elements.toast.textContent,
      };
    },
    async exerciseRoomDirtyMutationGuard() {
      const beforeRevision = state.project?.revision ?? null;
      const { variant } = currentRoomVariant();
      const accepted = await executeRoomMutation({
        operation: 'room-resize', target: `${variant.roomVariantId}:${variant.version}:visual-guard`,
        path: `/api/projects/${encodeURIComponent(state.project.projectId)}/rooms/${encodeURIComponent(variant.roomVariantId)}/resize`,
        body: { expectedRoomVariantVersion: variant.version, width: variant.width, height: variant.height, removePlacementIds: [], removeConnectorIds: [] },
        successMessage: 'Unexpected dirty-draft resize.',
      });
      return { accepted, beforeRevision, afterRevision: state.project?.revision ?? null, message: elements.toast.textContent };
    },
    async refreshVisualEvidence() {
      await publishVisualEvidence();
      const preview = document.querySelector('.room-placement-preview .useful-asset-preview');
      const image = preview?.querySelector('.asset-preview.ready img');
      return {
        ready: preview?.dataset.previewReady ?? null,
        loaded: Boolean(image?.complete && image.naturalWidth > 0),
      };
    },
    async rerenderA17Candidate() {
      if (visualFixture !== 'a1-7' || state.workspace !== 'tasks' || !state.project) return false;
      await loadProject(state.project.projectId);
      await publishVisualEvidence();
      return true;
    },
    async exerciseA17ChangedProjectionRetention() {
      const projectId = state.project?.projectId;
      const taskId = state.taskUi.view === 'detail' ? state.taskUi.selectedTaskId : null;
      if (visualFixture !== 'a1-7' || state.workspace !== 'tasks' || !projectId || !taskId
          || state.taskAdoption?.projectId !== projectId || state.taskAdoption.taskId !== taskId
          || state.taskAdoption.projection.availability !== 'AVAILABLE') return null;
      const changedProjection = structuredClone(state.taskAdoption.projection);
      const latest = changedProjection.adoptions.at(-1);
      if (!latest?.quality?.unresolvedWarnings?.length) return null;
      latest.quality.unresolvedWarnings[0].explanation += ' Compatible refresh probe.';
      const beforeSection = document.querySelector('[data-processing-adoption]');
      state.taskAdoption = { projectId, taskId, projection: changedProjection };
      renderWorkspace({ preserveTaskContext: true });
      const changedSection = document.querySelector('[data-processing-adoption]');
      const restored = await loadSelectedTaskAdoption({ preserveTaskContext: true });
      await publishVisualEvidence();
      return {
        changedSectionCreated: Boolean(changedSection && changedSection !== beforeSection),
        restored,
      };
    },
  });
}

elements['workspace-content'].addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-source-intake-form]');
  if (!form) return;
  event.preventDefault();
  if (!state.project || !state.agentAccessCsrf || state.sourceMutationPending || state.cutterPending
    || elements['project-select'].value !== state.project.projectId) {
    showToast('Source import is unavailable while the project context is changing.');
    return;
  }
  const operationProjectId = state.project.projectId;
  const operationRevision = state.project.revision;
  const operationCsrf = state.agentAccessCsrf;
  const operationForm = form;
  const fields = new FormData(form);
  const file = fields.get('file');
  const stagedIntake = state.sourceIntakes.find((intake) => (
    intake.state === 'STAGED' && intake.intakeId === state.resumingIntakeId
  ));
  if (!stagedIntake && (!(file instanceof File) || file.size === 0)) return;
  const sourceOrigin = stagedIntake?.origin ?? String(fields.get('origin'));
  state.sourceDraft = {
    sourceId: String(fields.get('sourceId')), name: String(fields.get('name')), origin: sourceOrigin,
    prompt: String(fields.get('prompt') ?? ''), provider: String(fields.get('provider') ?? ''),
    model: String(fields.get('model') ?? ''), modelVersion: String(fields.get('modelVersion') ?? ''),
  };
  const status = form.querySelector('[data-source-status]');
  const submit = form.querySelector('button[type="submit"]');
  const uploadIdempotencyKey = stagedIntake
    ? null
    : sourceOperationKey('source-intake-upload', 'pending', operationProjectId);
  const commitIdempotencyTarget = stagedIntake?.intakeId ?? 'pending';
  const commitIdempotencyKey = sourceOperationKey(
    'source-intake-commit', commitIdempotencyTarget, operationProjectId,
  );
  const operationIsCurrent = () => (
    state.sourceMutationPending
    && state.project?.projectId === operationProjectId
    && state.project.revision === operationRevision
    && state.agentAccessCsrf === operationCsrf
    && sourceIntakeFormCache === operationForm
  );
  const assertOperationCurrent = () => {
    if (operationIsCurrent()) return;
    const error = new Error('The source import context changed before the operation completed. No further mutation was sent.');
    error.code = 'SOURCE_INTAKE_CONTEXT_CHANGED';
    throw error;
  };
  setSourceMutationPending(true); form.setAttribute('aria-busy', 'true'); submit.disabled = true;
  status.textContent = stagedIntake ? 'Committing staged source…' : 'Verifying and staging source…';
  let intake = stagedIntake ? { intakeId: stagedIntake.intakeId, artifact: stagedIntake.intake.artifact } : null;
  let durableIntakeReady = Boolean(stagedIntake);
  try {
    if (!intake) {
      const expectedDigest = await sha256Hex(file);
      assertOperationCurrent();
      intake = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/source-intakes`, {
        method: 'POST',
        headers: {
          'content-type': file.type,
          'x-numberdroid-studio-csrf': operationCsrf,
          'x-numberdroid-idempotency-key': uploadIdempotencyKey,
          'x-numberdroid-source-origin': sourceOrigin,
          'x-numberdroid-expected-sha256': expectedDigest,
        },
        body: file,
      });
      assertOperationCurrent();
      if (intake?.schemaVersion !== 1 || intake.projectId !== operationProjectId
        || typeof intake.intakeId !== 'string' || !intake.intakeId
        || !intake.artifact || typeof intake.artifact.uri !== 'string') {
        const error = new Error('The source intake response did not match the captured project context.');
        error.code = 'SOURCE_INTAKE_CONTEXT_CHANGED';
        throw error;
      }
      clearSourceOperationKey('source-intake-upload', 'pending', operationProjectId);
      if (!state.sourceIntakes.some((candidate) => candidate.intakeId === intake.intakeId)) {
        state.sourceIntakes.push({
          schemaVersion: 1,
          projectId: operationProjectId,
          intakeId: intake.intakeId,
          state: 'STAGED',
          origin: sourceOrigin,
          intake: { artifact: intake.artifact },
        });
      }
      state.resumingIntakeId = intake.intakeId;
      durableIntakeReady = true;
      status.textContent = 'Source staged; committing semantic revision…';
    }
    assertOperationCurrent();
    const nullable = (value) => String(value || '').trim() || null;
    const generated = sourceOrigin === 'imported_generation';
    const committed = await api(`/api/projects/${encodeURIComponent(operationProjectId)}/sources`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': operationCsrf },
      body: JSON.stringify({
        expectedRevision: operationRevision,
        idempotencyKey: commitIdempotencyKey,
        intakeId: intake.intakeId,
        sourceId: String(fields.get('sourceId')),
        name: String(fields.get('name')),
        artifactUri: intake.artifact.uri,
        mediaType: intake.artifact.mediaType,
        byteSize: intake.artifact.byteSize,
        width: intake.artifact.width,
        height: intake.artifact.height,
        provenance: {
          origin: sourceOrigin,
          prompt: generated ? nullable(fields.get('prompt')) : null,
          negativePrompt: null,
          seed: null,
          provider: generated ? nullable(fields.get('provider')) : null,
          model: generated ? nullable(fields.get('model')) : null,
          modelVersion: generated ? nullable(fields.get('modelVersion')) : null,
          generator: null,
          parameters: {},
          referenceArtifactUris: [],
          parentSourceIds: [],
        },
      }),
    });
    assertOperationCurrent();
    if (committed?.schemaVersion !== 1 || committed.projectId !== operationProjectId
      || committed.revision !== operationRevision + 1) {
      const error = new Error('The source commit response did not match the captured project and revision context.');
      error.code = 'SOURCE_INTAKE_CONTEXT_CHANGED';
      throw error;
    }
    clearSourceOperationKey('source-intake-commit', commitIdempotencyTarget, operationProjectId);
    state.sourceDraft = null; state.resumingIntakeId = null; state.sourcesUi.importOpen = false; resetSourceIntakeForm();
    await loadProject(operationProjectId);
    showToast('Source imported through an atomic intake claim.');
  } catch (error) {
    const errorText = `${error.code || 'ERROR'}: ${error.message}`;
    status.textContent = errorText;
    const needsStagedRecovery = durableIntakeReady && intake && state.resumingIntakeId === intake.intakeId;
    if (needsStagedRecovery) resetSourceIntakeForm();
    const projectReloaded = state.project?.projectId === operationProjectId
      ? await loadProject(operationProjectId).catch(() => false)
      : false;
    if (needsStagedRecovery && !projectReloaded) renderWorkspace();
    const stillStaged = durableIntakeReady && intake
      && state.resumingIntakeId === intake.intakeId
      && state.sourceIntakes.some((candidate) => candidate.intakeId === intake.intakeId && candidate.state === 'STAGED');
    const activeStatus = elements['workspace-content'].querySelector('[data-source-status]');
    if (activeStatus) activeStatus.textContent = stillStaged
      ? `${errorText} Intake ${intake.intakeId} remains staged; retry commits this exact artifact or discard it.`
      : errorText;
    showToast(errorText);
  } finally {
    setSourceMutationPending(false);
    if (form.isConnected) {
      form.removeAttribute('aria-busy'); submit.disabled = !state.agentAccessCsrf;
    }
  }
});
elements['workspace-content'].addEventListener('click', async (event) => {
  const resume = event.target.closest('[data-resume-source-intake]');
  const discard = event.target.closest('[data-discard-source-intake]');
  if ((!resume && !discard) || state.sourceMutationPending) return;
  const intakeId = (resume || discard).dataset.resumeSourceIntake ?? (resume || discard).dataset.discardSourceIntake;
  if (resume) {
    const selectedFile = sourceIntakeFormCache?.querySelector('[data-source-file]')?.files?.[0] ?? null;
    if (selectedFile && !window.confirm(
      `Resume staged intake ${intakeId}? The selected file ${selectedFile.name} and the current import form will be cleared.`,
    )) return;
    resetSourceIntakeForm();
    state.resumingIntakeId = intakeId;
    state.sourceDraft = null;
    state.sourcesUi.tab = 'images';
    state.sourcesUi.importOpen = true;
    renderWorkspace();
    elements['workspace-content'].querySelector('[name="sourceId"]')?.focus();
    return;
  }
  if (!state.project || !state.agentAccessCsrf
    || !window.confirm('Discard this staged source intake and release its temporary project reference?')) return;
  discard.disabled = true;
  try {
    await api(`/api/projects/${encodeURIComponent(state.project.projectId)}/source-intakes/${encodeURIComponent(intakeId)}/abandon`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify({ idempotencyKey: sourceOperationKey('source-intake-abandon', intakeId) }),
    });
    clearSourceOperationKey('source-intake-abandon', intakeId);
    if (state.resumingIntakeId === intakeId) state.resumingIntakeId = null;
    await loadProject(state.project.projectId);
    showToast('Staged source intake discarded.');
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    await loadProject(state.project.projectId).catch(() => {});
  }
});
elements['workspace-content'].addEventListener('click', async (event) => {
  const propose = event.target.closest('[data-source-review-propose]');
  const decide = event.target.closest('[data-source-review-decision]');
  const button = propose || decide;
  if (!button || !state.project || !state.agentAccessCsrf || state.sourceMutationPending) return;
  const action = propose ? 'propose' : 'decide';
  const disposition = decide?.dataset.sourceReviewDecision;
  let note = null;
  if (disposition === 'REJECTED') {
    note = window.prompt('Why is this source being rejected? A reason is required.');
    if (note === null) return;
    note = note.trim();
    if (!note) {
      showToast('A rejection reason is required.');
      return;
    }
  }
  if (action === 'decide' && !window.confirm(`${disposition === 'APPROVED' ? 'Approve' : 'Reject'} this original source? This records an explicit owner decision.`)) return;
  button.disabled = true;
  try {
    await api(`/api/projects/${encodeURIComponent(state.project.projectId)}/sources/${encodeURIComponent(button.dataset.sourceId)}/review`, {
      method: 'POST',
      headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
      body: JSON.stringify({
        expectedRevision: state.project.revision,
        idempotencyKey: `source-review.${crypto.randomUUID()}`,
        action,
        ...(note ? { note } : {}),
        ...(disposition ? { disposition, confirm: true } : {}),
      }),
    });
    await loadProject(state.project.projectId);
    showToast(action === 'propose' ? 'Source proposed for human review.' : `Source ${disposition.toLowerCase()}.`);
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
    await loadProject(state.project.projectId).catch(() => {});
  }
});
elements['workspace-content'].addEventListener('click', async (event) => {
  const button = event.target.closest('[data-demo-action]');
  if (!button || state.sourceMutationPending) return;
  button.disabled = true;
  try {
    const response = await api(`/api/demo/action?action=${encodeURIComponent(button.dataset.demoAction)}`, {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
    });
    state.labResult = {
      ok: true,
      action: button.textContent,
      code: response.replayed ? 'REPLAYED_WITHOUT_DUPLICATE' : 'COMMITTED',
      message: response.replayed ? `Original revision ${response.revision} returned; project head did not advance.` : `Revision ${response.revision} committed.`,
    };
  } catch (error) {
    state.labResult = { ok: false, action: button.textContent, code: error.code || 'ERROR', message: error.message };
  }
  await refresh({ quiet: true });
  showToast(`${state.labResult.code}: ${state.labResult.message}`);
});
elements['demo-button'].addEventListener('click', async () => {
  if (roomMoveTools.hasPending()) { showToast('Save or discard all Room changes first.'); return; }
  if (!mayAbandonAssetAuthoring()) return;
  if (state.cutterPending || state.sourceMutationPending || state.assetMutationPending
      || state.roomMutationPending || state.backupMutationPending) return;
  elements['demo-button'].disabled = true;
  try {
    const project = await api('/api/demo', {
      method: 'POST', headers: { 'x-numberdroid-studio-csrf': state.agentAccessCsrf },
    });
    await loadProjects(project.projectId); showToast('Demo created through the transactional command core.');
  } catch (error) {
    showToast(`${error.code || 'ERROR'}: ${error.message}`);
  } finally {
    updateMutationControls();
  }
});
window.addEventListener('hashchange', () => {
  if (state.sourceMutationPending || state.assetMutationPending || state.roomMutationPending
      || state.backupMutationPending) {
    history.replaceState(null, '', `#${state.workspace}`);
    return;
  }
  const nextWorkspace = location.hash.slice(1) || 'overview';
  if (state.uiMode === 'remote' && nextWorkspace === 'backups') {
    history.replaceState(null, '', `#${state.workspace}`);
    showToast('Backups remain available only on the local Studio.');
    return;
  }
  if (nextWorkspace === state.workspace) { void publishVisualEvidence(); return; }
  if (!mayAbandonAssetAuthoring()) { history.replaceState(null, '', `#${state.workspace}`); return; }
  if (state.workspace === 'rooms' && !mayLeaveRoomNavigation(() => { location.hash = nextWorkspace; })) { history.replaceState(null, '', '#rooms'); return; }
  if (state.workspace === 'rooms') state.roomNavigation.creation = null;
  if (nextWorkspace === 'rooms') {
    state.roomNavigation.route = state.roomUi.pendingPlacementAdd || state.roomUi.shapeDraft?.dirty || state.roomUi.dirty ? 'editor' : 'list';
    state.roomNavigation.origin = null;
  }
  cancelPinnedAssetsOnWorkspaceExit(nextWorkspace);
  if (state.workspace === 'tasks' && nextWorkspace !== 'tasks') {
    taskSelectionGeneration += 1;
    cancelTaskAdoptionLoad({ channel: 'selection' });
  }
  if (state.workspace === 'backups' && nextWorkspace !== 'backups') cancelBackupLoad();
  state.workspace = nextWorkspace; renderWorkspace();
  if (state.workspace === 'tasks' && state.taskUi.view === 'detail') void loadSelectedTaskAdoption();
  if (state.workspace === 'backups') void loadBackupOverview();
  void publishVisualEvidence();
});

await refresh({ quiet: true });
if (visualFixture === 'agent-access') setAgentAccessPanel(true);
await publishVisualEvidence();
if (!visualFixture) setInterval(() => refresh({ quiet: true, passive: true, background: true }), 5000);
