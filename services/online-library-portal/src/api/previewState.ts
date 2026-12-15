export type PreviewDataState = 'data' | 'loading' | 'empty' | 'error';

function isPreviewDataState(value: string | null): value is PreviewDataState {
  return value === 'data' || value === 'loading' || value === 'empty' || value === 'error';
}

export function getPreviewState(): PreviewDataState {
  const queryState = new URLSearchParams(window.location.search).get('previewState');
  if (isPreviewDataState(queryState)) return queryState;
  const storedState = localStorage.getItem('previewState');
  return isPreviewDataState(storedState) ? storedState : 'data';
}

export function setPreviewState(state: PreviewDataState): void {
  localStorage.setItem('previewState', state);
  const url = new URL(window.location.href);
  url.searchParams.set('previewState', state);
  window.history.replaceState({}, '', url);
  window.dispatchEvent(new Event('preview-state-change'));
}
