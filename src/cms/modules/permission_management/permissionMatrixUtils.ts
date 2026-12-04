import type { MatrixAction, ModulePermissionMatrix, PermissionTask } from './types';

export const MATRIX_ACTIONS: ReadonlyArray<{ code: MatrixAction; label: string }> = [
  { code: 'view', label: 'Xem' },
  { code: 'create', label: 'Tạo' },
  { code: 'edit', label: 'Sửa' },
  { code: 'publish', label: 'Xuất bản' },
  { code: 'delete', label: 'Xóa' },
  { code: 'export', label: 'Xuất file' },
  { code: 'configure', label: 'Cấu hình' },
];

const MATRIX_ACTION_SET = new Set<MatrixAction>(MATRIX_ACTIONS.map((item) => item.code));

export function parseSupportedActions(listFunction?: string | null): Set<MatrixAction> {
  if (!listFunction || !listFunction.trim()) {
    return new Set<MatrixAction>(MATRIX_ACTIONS.map((item) => item.code));
  }
  const parsed = listFunction
    .split(',')
    .map((token) => token.trim().toLowerCase() as MatrixAction)
    .filter((action) => MATRIX_ACTION_SET.has(action));

  return parsed.length > 0 ? new Set<MatrixAction>(parsed) : new Set<MatrixAction>(['view']);
}

export function countRoleSupportedPermissions(
  matrix: ModulePermissionMatrix,
  tasks: readonly PermissionTask[]
): { granted: number; total: number } {
  const seenTaskIds = new Set<string>();
  let granted = 0;
  let total = 0;

  for (const task of tasks) {
    if (seenTaskIds.has(task.id)) continue;
    seenTaskIds.add(task.id);

    const supported = parseSupportedActions(task.listFunction);
    total += supported.size;

    const taskMatrix = matrix[task.id];
    if (!taskMatrix) continue;
    for (const action of supported) {
      if (taskMatrix[action] === 'allowed') {
        granted += 1;
      }
    }
  }

  return { granted, total };
}
