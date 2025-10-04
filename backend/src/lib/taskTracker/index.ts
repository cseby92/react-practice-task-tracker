import {PatchTaskBody, PostTaskBody} from "../../app";
import {start} from "node:repl";

export class TaskNotFoundError extends Error {}

export type Task = {
    id: number;
    title: string;
    completed: boolean;
    createdAt: Date;
};

class TaskTracker {
    public TASK_NUMBER = 1000;
    private currentTaskNumber = this.TASK_NUMBER;
    private tasks: Array<Task>;

    constructor() {
        this.tasks = Array.from({length: this.TASK_NUMBER}).map((_, i) => ({
            id: i+1,
            title: `Task ${i+1}`,
            completed: Math.random() > 0.5,
            createdAt: new Date(),
        }));
    }

    public getTasksForIdBefore(id: number, limit: number): Array<Task> {
        const startIndex = this.findStartIndex(id); // az első elem indexe, ami < id
        const fromIndex = Math.max(0, startIndex - limit);
        return this.tasks.slice(fromIndex, startIndex);
    }

    public getTasksForIdAfter(id: number, limit: number, ): Array<Task> {
        const startIndex = this.findStartIndex(id);
        console.log(startIndex);
        console.log(limit);
        return this.tasks.slice(startIndex, startIndex + limit);
    }

    private findStartIndex(afterId: number): number {
        if (afterId <= 0) return 0;
        let low = 0, high = this.tasks.length - 1;
        while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            if (this.tasks[mid].id <= afterId) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return low; // az első t.id > after
    }

    public getTasksForPage(from: number, to: number): Array<Task> {
        return this.tasks.slice(from,  to);
    }

    public getPrevCursorForId(id: number, limit: number): number | null {
        const startIndex = this.findStartIndex(id);
        const fromIndex = Math.max(0, startIndex - limit);
        return fromIndex > 0 ? this.tasks[fromIndex - 1].id : null;
    }

    public addTask(task: PostTaskBody): Task {
        this.currentTaskNumber++;
        const newTask = { ...task, createdAt: new Date(), id: this.currentTaskNumber };
        this.tasks.push(newTask);
        return newTask;
    }

    public updateTask(task: PatchTaskBody, id: number): Task {
        const index = this.tasks.findIndex(t => t.id === id);
        if(index === -1) {
            throw new TaskNotFoundError('Task not found :(');
        }
        const updatedTask = {...this.tasks[index], ...task};
        this.tasks[index] = updatedTask;
        return updatedTask;
    }

    public removeTask(id: number) {
        this.tasks = this.tasks.filter(t => t.id !== id);
    }
}

export default new TaskTracker();