import { useState, type CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import TaskFormDialog from '@/components/tasks/TaskFormDialog';
import { cn } from '@/lib/utils';
import * as tasksService from '@/services/tasks.service';
import { useTasksStore } from '@/store/tasks.store';
import type { ProjectMemberSummary } from '@/types/projects.types';
import { CRITICALITY_OPTIONS, type TaskResponse } from '@/types/tasks.types';

export interface KanbanCardProps {
  task: TaskResponse;
  projectId: string;
  isOwner: boolean;
  currentUserId: string | null;
  members: ProjectMemberSummary[];
  tasks: TaskResponse[];
}

function KanbanCard({ task, projectId, isOwner, currentUserId, members, tasks }: KanbanCardProps) {
  const setTasks = useTasksStore((state) => state.setTasks);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !isOwner && task.assignee?.id !== currentUserId,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const isPastDue = task.deadline !== null && new Date(task.deadline) < new Date() && task.status !== 'done';
  const criticality = CRITICALITY_OPTIONS.find((option) => option.value === task.criticality) ?? CRITICALITY_OPTIONS[0];

  function handleSuccess(): void {
    setRefreshError(null);
    void tasksService
      .getAll(projectId)
      .then((result) => setTasks(result))
      .catch(() => setRefreshError('Could not refresh tasks. Please reload.'));
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...(!isOwner && task.assignee?.id !== currentUserId ? {} : listeners)}
        className={cn('kanban-card', isDragging && 'kanban-card--dragging')}
        role="button"
        tabIndex={0}
        aria-label={`Open task: ${task.title}`}
        onClick={() => setDialogOpen(true)}
      >
        <p className="kanban-card__title">{task.title}</p>
        <div className="kanban-card__meta">
          <span className="kanban-card__assignee">{task.assignee?.name ?? 'Unassigned'}</span>
          <span className={cn('kanban-card__deadline', isPastDue && 'kanban-card__deadline--past')}>
            {task.deadline ? new Date(task.deadline).toLocaleDateString() : '-'}
          </span>
        </div>
        <div className="kanban-card__footer">
          <span className={cn('kanban-card__criticality', criticality.cssClass)}>{criticality.label}</span>
          <div className="kanban-card__score-wrap">
            <span className="kanban-card__score">{task.priorityScore.toFixed(2)}</span>
            <div className="score-bar"><div className="score-bar__fill" style={{ width: `${Math.min(task.priorityScore * 100, 100)}%` }} /></div>
          </div>
        </div>
      </div>

      <div className={cn('server-error-inline', refreshError && 'visible')} role="alert">
        <span>{refreshError}</span>
      </div>

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        projectId={projectId}
        members={members}
        tasks={tasks}
        editingTask={task}
        onSuccess={handleSuccess}
        readOnly={!isOwner}
      />
    </>
  );
}

export default KanbanCard;
