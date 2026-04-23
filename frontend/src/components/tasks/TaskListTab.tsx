import { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import DeleteTaskDialog from '@/components/tasks/DeleteTaskDialog';
import TaskFormDialog from '@/components/tasks/TaskFormDialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import * as tasksService from '@/services/tasks.service';
import { useProjectsStore } from '@/store/projects.store';
import { useTasksStore } from '@/store/tasks.store';
import { CRITICALITY_OPTIONS, TASK_STATUS_OPTIONS, type TaskResponse } from '@/types/tasks.types';

export interface TaskListTabProps {
  projectId: string;
}

function TaskListTab({ projectId }: TaskListTabProps) {
  const tasks = useTasksStore((state) => state.tasks);
  const sortBy = useTasksStore((state) => state.sortBy);
  const filterAssigneeId = useTasksStore((state) => state.filterAssigneeId);
  const setSortBy = useTasksStore((state) => state.setSortBy);
  const setFilterAssignee = useTasksStore((state) => state.setFilterAssignee);
  const setTasks = useTasksStore((state) => state.setTasks);
  const currentProject = useProjectsStore((state) => state.currentProject);

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [deletingTask, setDeletingTask] = useState<TaskResponse | null>(null);

  const role = currentProject?.role;
  const members = currentProject?.members ?? [];

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((task) => {
      if (filterAssigneeId === null) return true;
      if (filterAssigneeId === 'unassigned') return task.assignee === null;
      return task.assignee?.id === filterAssigneeId;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') return b.priorityScore - a.priorityScore;
      if (sortBy === 'deadline') {
        if (a.deadline === null && b.deadline === null) return 0;
        if (a.deadline === null) return 1;
        if (b.deadline === null) return -1;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      const nameA = a.assignee?.name ?? '';
      const nameB = b.assignee?.name ?? '';
      if (nameA.length === 0 && nameB.length === 0) return 0;
      if (nameA.length === 0) return 1;
      if (nameB.length === 0) return -1;
      return nameA.localeCompare(nameB);
    });
  }, [filterAssigneeId, sortBy, tasks]);

  function handleTaskSaved(): void {
    void tasksService
      .getAll(projectId)
      .then((result) => setTasks(result))
      .catch(() => toast.error('Could not refresh tasks. Please reload.'));
  }

  function handleTaskDeleted(): void {
    void tasksService
      .getAll(projectId)
      .then((result) => setTasks(result))
      .catch(() => toast.error('Could not refresh tasks. Please reload.'));
  }

  const filterValue = filterAssigneeId === null ? '__all__' : filterAssigneeId === 'unassigned' ? '__unassigned__' : filterAssigneeId;

  return (
    <TooltipProvider>
      <section>
        <div className="controls-row">
          <div className="controls-left">
          <span className="filter-label">Assignee</span>
          <div className="filter-select-wrap">
            <select
              className="filter-select"
              value={filterValue}
              onChange={(e) => {
                const value = e.target.value;
                if (value === '__all__') setFilterAssignee(null);
                else if (value === '__unassigned__') setFilterAssignee('unassigned');
                else setFilterAssignee(value);
              }}
            >
              <option value="__all__">All</option>
              <option value="__unassigned__">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.name}</option>
              ))}
            </select>
            <svg className="filter-select-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 4.5L6 8.5L10 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          <span className="filter-label">Sort by</span>
          <div className="filter-select-wrap">
            <select
              className="filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'priority' | 'deadline' | 'assignee')}
            >
              <option value="priority">Priority Score</option>
              <option value="deadline">Deadline</option>
              <option value="assignee">Assignee</option>
            </select>
            <svg className="filter-select-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 4.5L6 8.5L10 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
        <div className="controls-right">
          {role === 'owner' ? (
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setShowCreateDialog(true)}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 2.333v9.334M2.333 7h9.334" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              New task
            </button>
          ) : null}
        </div>
        </div>

        <div className="task-table-wrap">
          <Table className="task-table">
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Criticality</TableHead>
                <TableHead>Priority Score</TableHead>
                {role === 'owner' ? <TableHead className="text-right">Actions</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleTasks.map((task) => {
                const statusOpt = TASK_STATUS_OPTIONS.find((option) => option.value === task.status);
                const criticality = CRITICALITY_OPTIONS.find((option) => option.value === task.criticality) ?? CRITICALITY_OPTIONS[0];
                const isPastDue = task.deadline !== null && new Date(task.deadline) < new Date() && task.status !== 'done';

                return (
                  <TableRow key={task.id}>
                    <TableCell className="task-title-cell">
                      {task.title.length > 40 ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-block max-w-full truncate">{task.title}</span>
                          </TooltipTrigger>
                          <TooltipContent>{task.title}</TooltipContent>
                        </Tooltip>
                      ) : (
                        task.title
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={cn('status-badge', statusOpt?.cssClass ?? '')}>
                        {statusOpt?.label ?? task.status}
                      </span>
                    </TableCell>
                    <TableCell className="task-assignee-cell">{task.assignee?.name ?? '—'}</TableCell>
                    <TableCell className={cn('task-deadline-cell', isPastDue ? 'past-due' : '')}>
                      {task.deadline ? new Date(task.deadline).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      <span className={cn('kanban-card__criticality', criticality.cssClass)}>{criticality.label}</span>
                    </TableCell>
                    <TableCell className="task-score-cell">
                      <div className="task-score-wrap">
                        <span>{task.priorityScore.toFixed(2)}</span>
                        <div className="score-bar"><div className="score-bar__fill" style={{ width: `${Math.min(task.priorityScore * 100, 100)}%` }} /></div>
                      </div>
                    </TableCell>
                    {role === 'owner' ? (
                      <TableCell className="task-actions-cell">
                      <button type="button" className="action-btn" aria-label="Edit task" onClick={() => setEditingTask(task)}>
                        <Pencil size={15} />
                      </button>
                      <button type="button" className="action-btn action-btn--danger" aria-label="Delete task" onClick={() => setDeletingTask(task)}>
                        <Trash2 size={15} />
                      </button>
                    </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {visibleTasks.length === 0 ? (
            <p className="table-empty">No tasks in this project.</p>
          ) : null}
        </div>

        <TaskFormDialog
          open={showCreateDialog || editingTask !== null}
          onOpenChange={(open) => {
            if (!open) {
              setShowCreateDialog(false);
              setEditingTask(null);
            }
          }}
          projectId={projectId}
          members={members}
          tasks={tasks}
          editingTask={editingTask}
          onSuccess={handleTaskSaved}
        />
        <DeleteTaskDialog
          open={deletingTask !== null}
          onOpenChange={(open) => {
            if (!open) setDeletingTask(null);
          }}
          task={deletingTask}
          projectId={projectId}
          onSuccess={handleTaskDeleted}
        />
      </section>
    </TooltipProvider>
  );
}

export default TaskListTab;
