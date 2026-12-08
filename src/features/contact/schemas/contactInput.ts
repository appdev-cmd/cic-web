import { z } from 'zod';
export const contactInputSchema = z.object({
  email: z.string().email().max(255),
  fullname: z.string().trim().max(255).optional(),
  telephone: z.string().max(255).optional(),
  subject: z.string().max(255).optional(),
  message: z.string().max(10000).optional(),
  formId: z.string().trim().max(120).optional(),
  formName: z.string().trim().max(200).optional(),
  locale: z.enum(['vi', 'en']).optional(),
  _hp: z.string().optional(),
});
export type ContactInput = z.infer<typeof contactInputSchema>;
