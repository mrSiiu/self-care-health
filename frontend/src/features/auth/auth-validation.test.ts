import { describe, expect, it } from "vitest";
import {
  evaluatePasswordStrength,
  utf8ByteLength,
  validateLoginInput,
  validateRegisterInput,
} from "./auth-validation";

describe("auth-validation", () => {
  it("tính đúng độ dài byte UTF-8 với tiếng Việt", () => {
    expect(utf8ByteLength("abc")).toBe(3);
    expect(utf8ByteLength("ă")).toBe(2);
    expect(utf8ByteLength("ệ")).toBe(3);
  });

  it("đánh giá độ mạnh mật khẩu theo đúng ngưỡng", () => {
    expect(evaluatePasswordStrength("")).toMatchObject({ score: 0, tooLong: false });
    expect(evaluatePasswordStrength("1234567")).toMatchObject({ score: 1, tooLong: false });
    expect(evaluatePasswordStrength("abcdefgh")).toMatchObject({ score: 1, tooLong: false });
    expect(evaluatePasswordStrength("MatKhau12")).toMatchObject({ score: 2, tooLong: false });
    expect(evaluatePasswordStrength("MatKhauAnToan!2026")).toMatchObject({ score: 3, tooLong: false });
    expect(evaluatePasswordStrength("ệ".repeat(25))).toMatchObject({
      score: 1,
      tooLong: true,
      bytes: 75,
    });
  });

  it("kiểm tra hợp lệ dữ liệu đăng nhập", () => {
    expect(validateLoginInput({ email: "", password: "" })).toEqual({
      email: "Vui lòng nhập email.",
      password: "Vui lòng nhập mật khẩu.",
    });
    expect(validateLoginInput({ email: "sai-email", password: "a".repeat(73) })).toEqual({
      email: "Email chưa đúng định dạng.",
      password: "Mật khẩu vượt quá giới hạn 72 byte.",
    });
    expect(validateLoginInput({ email: "khach@example.com", password: "password123" })).toEqual({});
  });

  it("kiểm tra hợp lệ dữ liệu đăng ký bao gồm giới hạn 72 byte và khớp mật khẩu", () => {
    expect(
      validateRegisterInput({
        name: "   ",
        email: "khach@",
        password: "short",
        confirmPassword: "other",
      }),
    ).toEqual({
      name: "Vui lòng nhập họ và tên.",
      email: "Email chưa đúng định dạng.",
      password: "Mật khẩu cần tối thiểu 8 ký tự.",
      confirmPassword: "Mật khẩu xác nhận chưa khớp.",
    });

    expect(
      validateRegisterInput({
        name: "Nguyễn Văn A",
        email: "khach@example.com",
        password: "ệ".repeat(25),
        confirmPassword: "ệ".repeat(25),
      }).password,
    ).toBe("Mật khẩu vượt quá giới hạn 72 byte UTF-8.");

    expect(
      validateRegisterInput({
        name: "Nguyễn Văn A",
        email: "khach@example.com",
        password: "MatKhauAnToan!2026",
        confirmPassword: "MatKhauAnToan!2026",
      }),
    ).toEqual({});
  });
});
