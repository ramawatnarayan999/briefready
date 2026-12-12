import { z } from 'zod';

export const ItemSchema = z.object({
  id: z.string(),
  status: z.enum(['confirmed', 'unclear', 'missing']),
  topic: z.string(),
  quote: z.string().nullable(),
  start: z.number().nullable(),
  end: z.number().nullable(),
  note: z.string(),
  qkey: z.string(),
  priority: z.enum(['High', 'Medium', 'Low']),
  source: z.string().optional(),
  addedByUser: z.boolean().optional(),
  editedByUser: z.boolean().optional(),
});
export type Item = z.infer<typeof ItemSchema>;
export const ItemsSchema = z.array(ItemSchema);
