import express, {RequestHandler} from "express";
import type { Request, Response } from "express-serve-static-core";
import cors, {CorsOptions} from "cors";
import taskTracker, {Task, TaskNotFoundError} from "./lib/taskTracker";

const PORT = 3001;
const PAGE_SIZE = 50;

type TasksQuery = {
    page?: string;
};

type CursorTasksQuery =
    | { after: string; limit: string; before?: never }
    | { before: string; limit: string; after?: never };

export type PostTaskBody = {
    title: string;
    completed: boolean;
};

export type PatchTaskBody = {
    title?: string;
    completed?: boolean;
}

const app = express();
app.use(express.json());

const corsOptions: CorsOptions = {
    origin: 'http://localhost:5173',
};
app.use(cors(corsOptions) as unknown as RequestHandler);

app.get('/tasks', (req: Request<object, object, object, CursorTasksQuery>, resp: Response) => {
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 100);
    let after: number | undefined;
    let before: number | undefined;

    if ('after' in req.query) {
        const val = parseInt(req.query.after as string, 10);
        if (Number.isNaN(val)) {
            return resp.status(400).json({
                error: "After query parameter should be an integer",
            });
        }
        after = val;
    } else if ('before' in req.query) {
        const val = parseInt(req.query.before as string, 10);
        if (Number.isNaN(val)) {
            return resp.status(400).json({
                error: "Before query parameter should be an integer",
            });
        }
        before = val;
    } else {
        after = 0;
    }

    let tasks : Task[];
    let nextCursor: number | null;
    let prevCursor: number | null;

    if (after !== undefined) {
        tasks = taskTracker.getTasksForIdAfter(after, limit);
        nextCursor = tasks.length > 0 ? tasks[tasks.length - 1].id : null;
        prevCursor = after > 0 ? taskTracker.getPrevCursorForId(after, limit) : null;
    } else {
        tasks = taskTracker.getTasksForIdBefore(before!, limit);
        nextCursor = tasks.length > 0 ? tasks[tasks.length - 1].id : null;
        prevCursor = taskTracker.getPrevCursorForId(before!, limit);
    }

    resp.status(200).json({
        tasks,
        nextCursor,
        prevCursor,
    });
});

//old slow page based pagination
// app.get('/tasks', (req: Request<object, object, object, TasksQuery>, resp: Response) => {
//     const page = parseInt(req.query.page ?? "1", 10);
//     if (!Number.isInteger(page)) {
//         return resp.status(400).json({
//             error: "Page parameter should be integer",
//         });
//     }
//     const tasks = taskTracker.getTasks((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
//     resp.status(200).json({
//         tasks,
//         pageSize: PAGE_SIZE,
//         page,
//     });
// });

app.post('/task', (req: Request<{}, any, PostTaskBody>, res) => {
    const task = req.body;
    const createdTask = taskTracker.addTask(task);
    res.status(201).json(createdTask);

});

app.patch('/task/:id', (req: Request<{ id: string }, any, PatchTaskBody>, res: Response) => {
    const id = parseInt(req.params.id);
    const taskUpdate = req.body;
    if (!taskUpdate || Object.keys(taskUpdate).length === 0 ) {
        return res.status(400).json({error: "Request body cannot be empty"});
    }
    if(isNaN(id)) {
        return res.status(400).json({error: "Id route param should be number"});
    }
    const updatedTask = taskTracker.updateTask(taskUpdate, id);
    res.status(200).json(updatedTask);
})

app.delete('/task/:id', (req: Request, res: Response) => {
    const id = parseInt(req.params.id);
    if(isNaN(id)) {
        return res.status(400).json({error: "Id route param should be number"});
    }
    taskTracker.removeTask(id);
    res.status(204).json({});
})

app.use( (req: Request, resp: Response) => {
   resp.status(404).json({error: "Not Found"});
});

app.use((err: any, req: Request, res: Response, next: Function) => {
    if (err instanceof TaskNotFoundError) {
        return res.status(404).json({ error: err.message || "Something was not found really" });
    }
    res.status(500).json({ error: err.message || "Internal server error" });
});


app.listen(PORT, ()=> {
    console.log(`Server started on port ${PORT}`);
})