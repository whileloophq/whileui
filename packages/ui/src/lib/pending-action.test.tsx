import { act, renderHook } from '../test/render';
import { pendingCallback } from '../test/async';
import { FAILED_MESSAGE, usePendingAction } from './pending-action';

describe('usePendingAction', () => {
  it('refuses a second run in the same frame, before React has rendered the first', async () => {
    const save = pendingCallback();
    const { result } = await renderHook(() => usePendingAction());
    await act(async () => {
      result.current.run('save', save.callback);
      result.current.run('save', save.callback);
    });
    expect(save.callback).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBe('save');
    await save.finish();
    expect(result.current.pending).toBeNull();
  });

  it('keeps the message of what failed, or says it did not go through', async () => {
    const { result } = await renderHook(() => usePendingAction());
    await act(async () => result.current.run('save', () => Promise.reject(new Error('Offline'))));
    expect(result.current.error).toBe('Offline');
    await act(async () =>
      result.current.run('save', () => {
        throw 'nothing useful';
      })
    );
    expect(result.current.error).toBe(FAILED_MESSAGE);
    expect(result.current.pending).toBeNull();
  });

  it('forgets a run still going once reset', async () => {
    const save = pendingCallback();
    const done = jest.fn();
    const { result } = await renderHook(() => usePendingAction());
    await act(async () => result.current.run('save', save.callback, done));
    await act(async () => result.current.reset());
    expect(result.current.pending).toBeNull();
    await save.finish();
    expect(done).not.toHaveBeenCalled();
  });
});
