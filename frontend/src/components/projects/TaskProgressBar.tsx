export interface TaskProgressBarProps {
  done: number;
  total: number;
}

function TaskProgressBar({ done, total }: TaskProgressBarProps) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="task-progress">
      <div className="task-progress-label">
        <span>{`${done} / ${total} tasks`}</span>
        <span>{`${percent}%`}</span>
      </div>
      <div className="task-progress-bar">
        <div className="task-progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default TaskProgressBar;
