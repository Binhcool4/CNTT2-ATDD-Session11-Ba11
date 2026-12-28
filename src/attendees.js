export function validateAttendees(value, capacity) {
  const isEmpty = value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
  if (isEmpty) {
    return {ok: false, error: 'Số người dự phải là số nguyên từ 1 trở lên'};
  }

  const normalized = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof normalized !== 'number' || !Number.isInteger(normalized) || normalized < 1) {
    return {ok: false, error: 'Số người dự phải là số nguyên từ 1 trở lên'};
  }

  if (typeof capacity === 'number' && Number.isFinite(capacity) && normalized > capacity) {
    return {ok: false, error: `Số người dự không được vượt sức chứa phòng (${capacity} người)`};
  }

  return {ok: true, value: normalized};
}
