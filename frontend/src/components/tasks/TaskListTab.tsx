import { useMemo, useState } from 'react';
import { Check, ChevronDown, Pencil, Trash2 } from 'lucide-react';

import DeleteTaskDialog from '@/components/tasks/DeleteTaskDialog';
import TaskFormDialog from '@/components/tasks/TaskFormDialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const [refreshError, setRefreshError] = useState<string | null>(null);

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
    setRefreshError(null);
    void tasksService
      .getAll(projectId)
      .then((result) => setTasks(result))
      .catch(() => setRefreshError('Could not refresh tasks. Please reload.'));
  }

  function handleTaskDeleted(): void {
    setRefreshError(null);
    void tasksService
      .getAll(projectId)
      .then((result) => setTasks(result))
      .catch(() => setRefreshError('Could not refresh tasks. Please reload.'));
  }

  const filterValue = filterAssigneeId === null ? '__all__' : filterAssigneeId === 'unassigned' ? '__unassigned__' : filterAssigneeId;

  return (
    <TooltipProvider>
      <section>
        <div className="controls-row">
          <div className="controls-left">
            <span className="filter-label">Assignee:</span>
            <Select
              value={filterValue}
              onValueChange={(value) => {
                if (value === '__all__') setFilterAssignee(null);
                else if (value === '__unassigned__') setFilterAssignee('unassigned');
                else setFilterAssignee(value);
              }}
            >
              <SelectTrigger className="w-[14rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All</SelectItem>
                <SelectItem value="__unassigned__">Unassigned</SelectItem>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="controls-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  Sort
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSortBy('priority')}>
                  <Check className={cn('h-4 w-4', sortBy === 'priority' ? 'opacity-100' : 'opacity-0')} />
                  Priority Score
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('deadline')}>
                  <Check className={cn('h-4 w-4', sortBy === 'deadline' ? 'opacity-100' : 'opacity-0')} />
                  Deadline
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSortBy('assignee')}>
                  <Check className={cn('h-4 w-4', sortBy === 'assignee' ? 'opacity-100' : 'opacity-0')} />
                  Assignee
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {role === 'owner' ? (
              <Button onClick={() => setShowCreateDialog(true)}>New task</Button>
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
                const statusLabel = TASK_STATUS_OPTIONS.find((option) => option.value === task.status)?.label ?? task.status;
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
                    <TableCell>{statusLabel}</TableCell>
                    <TableCell className="task-assignee-cell">{task.assignee?.name ?? '—'}</TableCell>
                    <TableCell className={cn('task-deadline-cell', isPastDue ? 'past-due' : '')}>
                      {task.deadline ? new Date(task.deadline).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      <span className={cn('text-xs font-medium px-2 py-0.5 rounded', criticality.cssClass)}>{criticality.label}</span>
                    </TableCell>
                    <TableCell className="task-score-cell">{task.priorityScore.toFixed(2)}</TableCell>
                    {role === 'owner' ? (
                      <TableCell className="task-actions-cell">
                        <Button variant="ghost" size="icon" aria-label="Edit task" onClick={() => setEditingTask(task)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="Delete task" onClick={() => setDeletingTask(task)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {visibleTasks.length === 0 ? (
            <p className="table-empty">{role === 'owner' ? 'No tasks yet. Create the first one.' : 'No tasks in this project.'}</p>
          ) : null}
        </div>

        <div className={`server-error${refreshError ? ' visible' : ''}`} role="alert">
          <span>{refreshError}</span>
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
