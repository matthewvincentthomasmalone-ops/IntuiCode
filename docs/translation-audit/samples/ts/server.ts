import express, { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "./db";

const app = express();
app.use(express.json());

const noteSchema = z.object({
  title: z.string().min(1).max(80),
  body: z.string().optional(),
  pinned: z.boolean().default(false),
});

type NoteInput = z.infer<typeof noteSchema>;

declare global {
  interface Window {
    appVersion: string;
  }
}

function requireUser(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    res.status(401).json({ message: "Sign in first" });
    return;
  }
  next();
}

app.get("/notes", requireUser, async (req: Request, res: Response) => {
  const notes = await prisma.note.findMany({
    where: { deleted: false },
    orderBy: { createdAt: "desc" },
    take: Number(req.query.limit ?? 20),
  });
  res.json(notes);
});

app.post("/notes", requireUser, async (req, res) => {
  const parsed = noteSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(parsed.error.flatten());
  }
  const input: NoteInput = parsed.data;
  const note = await prisma.note.create({ data: input });
  return res.status(201).json(note);
});

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message });
});

const port: number = parseInt(process.env.PORT || "3000", 10);
app.listen(port, () => {
  console.log(`Listening on ${port}`);
});

export default app;
