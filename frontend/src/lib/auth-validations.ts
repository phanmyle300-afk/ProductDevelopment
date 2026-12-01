import { z } from "zod";

// Password regex: at least 8 characters, at least 1 uppercase, 1 lowercase, 1 number
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const passwordMessage = "Mật khẩu tối thiểu 8 ký tự, bao gồm ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số.";

export const candidateRegisterSchema = z
  .object({
    role: z.literal("candidate").default("candidate"),
    fullName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập họ và tên.")
      .min(2, "Họ và tên tối thiểu 2 ký tự.")
      .max(100, "Họ và tên tối đa 100 ký tự."),
    email: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập địa chỉ email.")
      .email("Địa chỉ email không đúng định dạng."),
    password: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu.")
      .regex(passwordRegex, passwordMessage),
    confirmPassword: z
      .string()
      .min(1, "Vui lòng xác nhận mật khẩu."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Xác nhận mật khẩu không khớp với mật khẩu đã nhập.",
    path: ["confirmPassword"],
  });

export const recruiterRegisterSchema = z
  .object({
    role: z.literal("recruiter").default("recruiter"),
    fullName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập họ và tên.")
      .min(2, "Họ và tên tối thiểu 2 ký tự.")
      .max(100, "Họ và tên tối đa 100 ký tự."),
    companyEmail: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập email công ty.")
      .email("Email công ty không đúng định dạng."),
    password: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu.")
      .regex(passwordRegex, passwordMessage),
    confirmPassword: z
      .string()
      .min(1, "Vui lòng xác nhận mật khẩu."),
    companyName: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tên công ty / tổ chức.")
      .min(2, "Tên công ty tối thiểu 2 ký tự."),
    jobTitle: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập chức danh của bạn.")
      .min(2, "Chức danh tối thiểu 2 ký tự."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Xác nhận mật khẩu không khớp với mật khẩu đã nhập.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email.")
    .email("Địa chỉ email không hợp lệ."),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu."),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email.")
    .email("Địa chỉ email không hợp lệ."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu mới.")
      .regex(passwordRegex, passwordMessage),
    confirmPassword: z
      .string()
      .min(1, "Vui lòng xác nhận lại mật khẩu mới."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Xác nhận mật khẩu không khớp.",
    path: ["confirmPassword"],
  });

export type CandidateRegisterInput = z.infer<typeof candidateRegisterSchema>;
export type RecruiterRegisterInput = z.infer<typeof recruiterRegisterSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
