import { z } from 'zod';

export const nodeSchema = z
  .object({
    id: z.string().min(1),
    type: z.string().min(1),
    roomId: z.string().nullable(),
    label: z.string().optional(),
    x: z.number().finite().optional(),
    y: z.number().finite().optional(),
  })
  .strict();

export const edgeSchema = z
  .object({
    id: z.string().min(1),
    from: z.string().min(1),
    to: z.string().min(1),
    weight: z.number().nonnegative().finite(),
  })
  .strict();

export const roomSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().optional(),
    category: z.string().optional(),
    keywords: z.array(z.string()).optional(),
    accessible: z.boolean().optional(),
    primaryNodeId: z.string().optional(),
  })
  .strict();

export const floorGraphSchema = z
  .object({
    nodes: z.array(nodeSchema),
    edges: z.array(edgeSchema),
    rooms: z.array(roomSchema),
  })
  .strict();

export type GraphNode = z.infer<typeof nodeSchema>;
export type GraphEdge = z.infer<typeof edgeSchema>;
export type GraphRoom = z.infer<typeof roomSchema>;
export type FloorGraph = z.infer<typeof floorGraphSchema>;
