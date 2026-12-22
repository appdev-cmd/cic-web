/**
 * Tiện ích chuẩn hóa và rút gọn thông báo lỗi dùng chung cho toàn bộ CMS.
 * Tự động chuyển đổi các lỗi kỹ thuật (PostgreSQL, Foreign Key, Duplicate Key, Zod/Syntax error, Network/Runtime error)
 * thành thông điệp tiếng Việt ngắn gọn, thân thiện và dễ hiểu cho người dùng không chuyên kỹ thuật.
 */

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

const TECHNICAL_ERROR_PATTERNS = [
  'malformed array literal',
  'invalid input syntax',
  'null value in column',
  'violates not-null constraint',
  'violates check constraint',
  'value too long for type',
  'numeric field overflow',
  'division by zero',
  'deadlock detected',
  'could not serialize',
  'operator does not exist',
  'function ',
  'relation "',
  'column "',
  'table "',
  'schema "',
  'type "',
  'postgres',
  'pgrst',
  'supabase',
  'syntax error',
  'internal server error',
  'econnrefused',
  'econnreset',
  'etimedout',
  'enotfound',
  'cannot read properties',
  'cannot read property',
  'is not a function',
  'is not defined',
  'unexpected token',
  'unexpected end of json',
  'server components render',
  'digest',
  'typeerror',
  'referenceerror',
  'rangeerror',
];

export function sanitizeCmsErrorMessage(
  error: unknown,
  fallback = 'Thao tác không thành công. Vui lòng thử lại sau.'
): string {
  if (!error) return fallback;
  const msg =
    typeof error === 'string'
      ? error
      : error instanceof Error
      ? error.message
      : typeof error === 'object' &&
        error !== null &&
        'message' in error &&
        typeof (error as { message: unknown }).message === 'string'
      ? (error as { message: string }).message
      : '';
  const trimmed = msg.trim();
  if (!trimmed) return fallback;

  const lower = trimmed.toLowerCase();

  // 1. Lỗi trùng lặp dữ liệu (Unique Constraint)
  if (
    lower.includes('unique') ||
    lower.includes('duplicate key') ||
    lower.includes('duplicate') ||
    lower.includes('already exists') ||
    lower.includes('đã tồn tại')
  ) {
    if (VIETNAMESE_CHAR_REGEX.test(trimmed) && trimmed.length < 160 && !lower.includes('constraint')) {
      return trimmed;
    }
    return 'Dữ liệu này đã tồn tại trong hệ thống. Vui lòng kiểm tra lại.';
  }

  // 2. Lỗi ràng buộc khóa ngoại / dữ liệu liên kết
  if (
    lower.includes('foreign key') ||
    lower.includes('violates foreign key') ||
    lower.includes('_rel') ||
    lower.includes('còn dữ liệu liên quan') ||
    lower.includes('đang được sử dụng') ||
    lower.includes('đang được')
  ) {
    if (
      VIETNAMESE_CHAR_REGEX.test(trimmed) &&
      trimmed.length < 360 &&
      !lower.includes('foreign key') &&
      !lower.includes('violates') &&
      !lower.includes('constraint') &&
      !lower.includes('cic_') &&
      !lower.includes('_rel')
    ) {
      return trimmed;
    }
    if (
      lower.includes('foreign key') ||
      lower.includes('violates foreign key') ||
      lower.includes('_rel') ||
      lower.includes('còn dữ liệu liên quan') ||
      lower.includes('đang được sử dụng')
    ) {
      return 'Không thể thực hiện do mục này đang được liên kết với dữ liệu khác trong hệ thống.';
    }
  }

  // 3. Thiếu thông tin bắt buộc / Lỗi kiểm tra dữ liệu đầu vào
  if (
    lower.includes('null value in column') ||
    lower.includes('violates not-null constraint') ||
    lower.includes('missing') ||
    lower.includes('bắt buộc') ||
    lower.includes('required') ||
    lower.includes('chưa nhập')
  ) {
    if (VIETNAMESE_CHAR_REGEX.test(trimmed) && trimmed.length < 160 && !lower.includes('column')) {
      return trimmed;
    }
    return 'Vui lòng kiểm tra và điền đầy đủ các thông tin bắt buộc.';
  }

  if (
    lower.includes('invalid input') ||
    lower.includes('invalid_type') ||
    lower.includes('expected string') ||
    lower.includes('expected number') ||
    lower.includes('zoderror') ||
    lower.includes('validation')
  ) {
    return 'Dữ liệu nhập vào chưa đúng định dạng. Vui lòng kiểm tra lại các trường thông tin.';
  }

  // 4. Lỗi phân quyền / phiên đăng nhập
  if (
    lower.includes('permission') ||
    lower.includes('quyền') ||
    lower.includes('forbidden') ||
    lower.includes('unauthorized') ||
    lower.includes('access denied') ||
    lower.includes('unauthenticated')
  ) {
    if (VIETNAMESE_CHAR_REGEX.test(trimmed) && trimmed.length < 160) {
      return trimmed;
    }
    return 'Bạn không có quyền thực hiện thao tác này hoặc phiên đăng nhập đã hết hạn.';
  }

  // 5. Lỗi kết nối mạng
  if (
    lower.includes('fetch failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network error') ||
    lower.includes('timeout') ||
    lower.includes('timed out')
  ) {
    return 'Kết nối mạng không ổn định. Vui lòng kiểm tra kết nối và thử lại.';
  }

  // 6. Lỗi kỹ thuật / Database raw exception (PostgreSQL, Runtime, SQL...)
  if (TECHNICAL_ERROR_PATTERNS.some((pattern) => lower.includes(pattern))) {
    return fallback;
  }

  // 7. Chặn thông báo lỗi tiếng Anh thuần túy hoặc chứa mã kỹ thuật/stack trace
  if (
    !VIETNAMESE_CHAR_REGEX.test(trimmed) ||
    trimmed.length >= 360 ||
    trimmed.includes('{') ||
    trimmed.includes('at ') ||
    trimmed.includes('Error:') ||
    trimmed.includes('::') ||
    trimmed.includes('$1')
  ) {
    return fallback;
  }

  return trimmed;
}
