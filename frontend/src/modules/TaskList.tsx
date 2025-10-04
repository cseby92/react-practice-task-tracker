import {useEffect, useState} from "react";
import {Loading} from "./Loading.tsx";

type Task = {
    id: number;
    completed: boolean;
    createdAt: string;
    title: string;
}


export default function TaskList() {
    const [forwardCursor, setForwardCursor] = useState<number | null>(0);
    const [backwardCursor, setBackwardCursor] = useState<number | null>(null);
    const [tasks, setTasks] = useState<Array<Task>>([]);
    const [isLoading, setIsLoading] = useState(true);

    async function fetchTasks(forward: boolean) {
        setIsLoading(true);
        let url;
        if (forward) {
            url = `http://localhost:3001/tasks?after=${forwardCursor}&limit=50`;
        } else {
            url = `http://localhost:3001/tasks?before=${backwardCursor}&limit=50`;
        }
        const res = await fetch(url);
        const data = await res.json();
        setIsLoading(false);
        setTasks(data.tasks);
        if (forward) {
            setTasks(prev => [...prev, ...data.tasks]); // új elemek hozzáfűzése
            setForwardCursor(data.nextCursor);
            setBackwardCursor(data.prevCursor);
        } else {
            setTasks(prev => [...data.tasks, ...prev]); // visszafelé előre rakjuk
            setBackwardCursor(data.prevCursor);
        }
    }
    useEffect(() => {
        fetchTasks(true);
    }, [])

    return (<>
        {isLoading ? <Loading/> :
            <>
                {forwardCursor !== null && <button disabled={isLoading} onClick={() => fetchTasks(true)}>Load forward</button>}
                {backwardCursor !== null && <button disabled={isLoading} onClick={() => fetchTasks(false)}>Load backward</button>}
                <ul>
                    {
                        tasks.map(task => (
                            <li key={task.id} style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '5px 0', borderBottom: '1px solid #eee'}}>
                                <div>{task.title}</div>
                                <input type='checkbox' defaultChecked={task.completed}></input>
                                <div>{new Date(task.createdAt).toLocaleString()}</div>
                            </li>))
                    }
                </ul>
            </>

        }
    </>);
}