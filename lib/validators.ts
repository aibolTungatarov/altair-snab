import { z } from "zod";

import { BUSINESS_TYPES, MAX_DISCOUNT_PERCENT } from "@/lib/constants";
import { normalizePhone } from "@/lib/format";

/* ===== Базовые поля ===== */

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional().or(z.literal(""));

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Укажите e-mail")
  .max(254, "Слишком длинный e-mail")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Проверьте e-mail: например, name@company.ru")
  .transform((v) => v.toLowerCase());

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Укажите телефон")
  .refine((v) => normalizePhone(v) !== null, "Укажите телефон в формате +7 (900) 000-00-00");

export const innSchema = z
  .string()
  .trim()
  .min(1, "Укажите ИНН")
  .regex(/^(\d{10}|\d{12})$/, "ИНН состоит из 10 цифр (организация) или 12 цифр (ИП)");

export const kppSchema = z
  .string()
  .trim()
  .regex(/^\d{9}$/, "КПП состоит из 9 цифр")
  .optional()
  .or(z.literal(""));

export const passwordSchema = z
  .string()
  .min(8, "Пароль — не короче 8 символов")
  .max(72, "Пароль — не длиннее 72 символов")
  .regex(/[A-Za-zА-Яа-яЁё]/, "Добавьте в пароль хотя бы одну букву")
  .regex(/\d/, "Добавьте в пароль хотя бы одну цифру");

/* ===== Вход ===== */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Введите пароль"),
});
export type LoginValues = z.infer<typeof loginSchema>;

/* ===== Регистрация партнёра (2 шага) ===== */

export const registerCompanySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(3, "Укажите название компании")
    .max(200, "Слишком длинное название"),
  inn: innSchema,
  kpp: kppSchema,
  legalAddress: z
    .string()
    .trim()
    .min(10, "Укажите юридический адрес полностью")
    .max(300, "Слишком длинный адрес"),
  city: z.string().trim().min(2, "Укажите город").max(100, "Слишком длинное название города"),
  businessType: z.enum(BUSINESS_TYPES, "Выберите тип деятельности"),
  website: optionalText(200, "Слишком длинный адрес сайта"),
  comment: optionalText(1000, "Комментарий — не длиннее 1000 символов"),
});
export type RegisterCompanyValues = z.infer<typeof registerCompanySchema>;

export const registerContactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(5, "Укажите фамилию и имя")
    .max(150, "Слишком длинное имя")
    .refine((v) => v.split(/\s+/).length >= 2, "Укажите фамилию и имя"),
  jobTitle: optionalText(100, "Слишком длинная должность"),
  phone: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
  passwordConfirm: z.string().min(1, "Повторите пароль"),
  consent: z.boolean().refine((v) => v === true, "Нужно согласие на обработку данных"),
});
export type RegisterContactValues = z.infer<typeof registerContactSchema>;

export const registerSchema = registerCompanySchema
  .extend(registerContactSchema.shape)
  .refine((v) => v.password === v.passwordConfirm, {
    message: "Пароли не совпадают",
    path: ["passwordConfirm"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;
export type RegisterInput = z.input<typeof registerSchema>;

export const REGISTER_COMPANY_FIELDS = Object.keys(registerCompanySchema.shape) as Array<
  keyof RegisterCompanyValues
>;

/* ===== Обращение с сайта ===== */

export const leadSchema = z
  .object({
    name: z.string().trim().min(2, "Представьтесь, пожалуйста").max(120, "Слишком длинное имя"),
    company: optionalText(200, "Слишком длинное название"),
    phone: z
      .string()
      .trim()
      .refine((v) => v === "" || normalizePhone(v) !== null, "Укажите телефон в формате +7 (900) 000-00-00")
      .optional(),
    email: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), "Проверьте e-mail")
      .optional(),
    message: z
      .string()
      .trim()
      .min(10, "Опишите вопрос чуть подробнее")
      .max(2000, "Сообщение — не длиннее 2000 символов"),
    consent: z.boolean().refine((v) => v === true, "Нужно согласие на обработку данных"),
  })
  .refine((v) => Boolean(v.phone) || Boolean(v.email), {
    message: "Оставьте телефон или e-mail, чтобы мы могли ответить",
    path: ["phone"],
  });
export type LeadValues = z.infer<typeof leadSchema>;

/* ===== Кабинет ===== */

export const cartQtySchema = z.object({
  productId: z.uuid("Некорректный товар"),
  qty: z
    .number("Укажите количество")
    .int("Количество — целое число")
    .min(1, "Минимум 1")
    .max(100000, "Слишком большое количество"),
});

export const checkoutSchema = z.object({
  deliveryAddress: z
    .string()
    .trim()
    .min(10, "Укажите адрес доставки полностью")
    .max(300, "Слишком длинный адрес"),
  desiredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите дату")
    .optional()
    .or(z.literal("")),
  comment: optionalText(1000, "Комментарий — не длиннее 1000 символов"),
});
export type CheckoutValues = z.infer<typeof checkoutSchema>;

export const profilePhoneSchema = z.object({ phone: phoneSchema });

/* ===== Админ-панель ===== */

export const approveCompanySchema = z.object({
  companyId: z.uuid("Некорректная компания"),
  discountPercent: z
    .number("Укажите скидку числом")
    .min(0, "Скидка не может быть отрицательной")
    .max(MAX_DISCOUNT_PERCENT, `Скидка — не больше ${MAX_DISCOUNT_PERCENT} %`),
});

export const rejectCompanySchema = z.object({
  companyId: z.uuid("Некорректная компания"),
  reason: z
    .string()
    .trim()
    .min(5, "Укажите причину — партнёр увидит её на экране заявки")
    .max(500, "Причина — не длиннее 500 символов"),
});

export const uuidSchema = z.uuid("Некорректный идентификатор");
