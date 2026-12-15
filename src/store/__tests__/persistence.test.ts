import { beforeEach, describe, expect, it } from 'vitest';
import { clear } from 'idb-keyval';
import type { Save } from '../../domain/types';
import { exportSave, importSave, migrate, saveStore } from '../persistence';

const sample = (id = 'a'): Save => ({
  id, name: 'Test', schemaVersion: 1, createdAt: 1, updatedAt: 2,
  config: { edition: 'legacy', difficulty: 'hard', goal: 'max-efficiency', disableVitaChambers: true, wrenchOnly: false, noPlasmids: false, littleSisters: 'rescue', spoilers: 'discovery', startedFresh: true },
  log: [{ seq: 1, at: 1, kind: 'objective', targetId: 'o1', op: 'set' }], cursor: 1, currentLevelId: null, achievementDates: {},
});

describe('persistence', () => {
  beforeEach(async () => { await clear(); });

  it('round-trips a save', async () => {
    await saveStore.put(sample());
    expect((await saveStore.load('a'))?.log).toHaveLength(1);
    expect(await saveStore.list()).toHaveLength(1);
  });

  it('rejects invalid data and newer schema', () => {
    expect(() => migrate({ ...sample(), schemaVersion: 99 })).toThrow();
    expect(() => migrate({ id: 'x' })).toThrow();
  });

  it('import never overwrites existing saves', () => {
    const imported = importSave(exportSave(sample()), new Set(['a']));
    expect(imported.id).not.toBe('a');
    expect(importSave(exportSave(sample('z')), new Set(['a'])).id).toBe('z');
    expect(() => importSave('{"x":1}', new Set())).toThrow();
  });

  it('keeps at most 5 rotating backups', async () => {
    for (let i = 0; i < 8; i++) { await saveStore.backup(sample()); await new Promise((r) => setTimeout(r, 2)); }
    expect((await saveStore.listBackups('a')).length).toBeLessThanOrEqual(5);
  });
});
