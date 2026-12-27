/**
 * Kiểm tra dữ liệu đăng nhập và đăng ký phía trình duyệt.
 * Bám đúng ràng buộc backend `Identity.java`:
 * - name: bắt buộc, tối đa 100 ký tự
 * - email: bắt buộc, đúng định dạng, tối đa 255 ký tự
 * - password: tối thiểu 8 ký tự (khi đăng ký), tối đa 72 byte UTF-8
 */

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3;
  label: string;
  bytes: number;
  tooLong: boolean;
}

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const textEncoder = new TextEncoder();

export function utf8ByteLength(value: string): number {
  return textEncoder.encode(value).length;
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const bytes = utf8ByteLength(password);
  const tooLong = bytes > 72;

  if (!password) {
    return { score: 0, label: "", bytes: 0, tooLong: false };
  }
  if (tooLong) {
    return { score: 1, label: "Vượt quá 72 byte UTF-8", bytes, tooLong: true };
  }
  if (password.length < 8) {
    return { score: 1, label: "Yếu (tối thiểu 8 ký tự)", bytes, tooLong: false };
  }

  let variety = 0;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) variety += 1;
  if (/\d/.test(password)) variety += 1;
  if (/[^A-Za-z0-9]/.test(password)) variety += 1;

  if (password.length >= 12 && variety >= 2) {
    return { score: 3, label: "Mạnh", bytes, tooLong: false };
  }
  if (variety >= 2 || (password.length >= 10 && variety >= 1)) {
    return { score: 2, label: "Trung bình", bytes, tooLong: false };
  }
  return { score: 1, label: "Yếu", bytes, tooLong: false };
}

export function validateLoginInput(input: { email: string; password: string }): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const email = input.email.trim();

  if (!email) {
    errors.email = "Vui lòng nhập email.";
  } else if (email.length > 255 || !EMAIL_RE.test(email)) {
    errors.email = "Email chưa đúng định dạng.";
  }

  if (!input.password) {
    errors.password = "Vui lòng nhập mật khẩu.";
  } else if (utf8ByteLength(input.password) > 72) {
    errors.password = "Mật khẩu vượt quá giới hạn 72 byte.";
  }

  return errors;
}

export function validateRegisterInput(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const bytes = utf8ByteLength(input.password);

  if (!name) {
    errors.name = "Vui lòng nhập họ và tên.";
  } else if (name.length > 100) {
    errors.name = "Họ và tên tối đa 100 ký tự.";
  }

  if (!email) {
    errors.email = "Vui lòng nhập email.";
  } else if (email.length > 255 || !EMAIL_RE.test(email)) {
    errors.email = "Email chưa đúng định dạng.";
  }

  if (!input.password) {
    errors.password = "Vui lòng tạo mật khẩu.";
  } else if (input.password.length < 8) {
    errors.password = "Mật khẩu cần tối thiểu 8 ký tự.";
  } else if (bytes > 72) {
    errors.password = "Mật khẩu vượt quá giới hạn 72 byte UTF-8.";
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = "Vui lòng nhập lại mật khẩu.";
  } else if (input.confirmPassword !== input.password) {
    errors.confirmPassword = "Mật khẩu xác nhận chưa khớp.";
  }

  return errors;
}
