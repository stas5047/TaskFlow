import { useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  rectIntersection,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import KanbanColumn from '@/components/tasks/KanbanColumn';
import * as tasksService from '@/services/tasks.service';
import { useAuthStore } from '@/store/auth.store';
import { useProjectsStore } from '@/store/projects.store';
import { useTasksStore } from '@/store/tasks.store';
import { TASK_STATUS_OPTIONS, type TaskStatus } from '@/types/tasks.types';

export interface TaskBoardTabProps {
  projectId: string;
}

function TaskBoardTab({ projectId }: TaskBoardTabProps) {
  const tasks = useTasksStore((state) => state.tasks);
  const updateTask = useTasksStore((state) => state.updateTask);
  const currentProject = useProjectsStore((state) => state.currentProject);
  const currentUserId = useAuthStore((state) => state.user?.id ?? null);
  const [dragError, setDragError] = useState<string | null>(null);

  const isOwner = currentProject?.role === 'owner';
  const members = currentProject?.members ?? [];
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const tasksByStatus = useMemo(() => {
    return TASK_STATUS_OPTIONS.map(({ value, label }) => ({
      value,
      label,
      tasks: tasks.filter((task) => task.status === value),
    }));
  }, [tasks]);

  function handleDragEnd(event: DragEndEvent): void {
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const newStatusCandidate = String(over.id);
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    if (!isOwner && task.assignee?.id !== currentUserId) return;
    let targetStatus = TASK_STATUS_OPTIONS.find((option) => option.value === newStatusCandidate)?.value as
      | TaskStatus
      | undefined;
    if (!targetStatus) {
      const overTask = tasks.find((item) => item.id === newStatusCandidate);
      if (overTask) targetStatus = overTask.status;
    }
    if (!targetStatus || task.status === targetStatus) return;
    const newStatus = targetStatus;

    const oldStatus = task.status;
    updateTask({ ...task, status: newStatus });
    setDragError(null);

    void tasksService.updateStatus(projectId, taskId, { status: newStatus }).catch(() => {
      updateTask({ ...task, status: oldStatus });
      setDragError('Failed to update task status. Please try again.');
    });
  }

  return (
    <section className="kanban-board">
      <DndContext sensors={sensors} collisionDetection={rectIntersection} onDragEnd={handleDragEnd}>
        <div className="kanban-board__columns">
          {tasksByStatus.map(({ value, label, tasks: statusTasks }) => (
            <KanbanColumn
              key={value}
              status={value}
              label={label}
              tasks={statusTasks}
              projectId={projectId}
              isOwner={isOwner}
              currentUserId={currentUserId}
              members={members}
              allTasks={tasks}
            />
          ))}
        </div>
      </DndContext>

      <div className={`server-error${dragError ? ' visible' : ''}`} role="alert">
        <span>{dragError}</span>
      </div>
    </section>
  );
}

export default TaskBoardTab;
