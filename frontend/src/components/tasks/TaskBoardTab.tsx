import { useMemo, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

import KanbanColumn from '@/components/tasks/KanbanColumn';
import * as tasksService from '@/services/tasks.service';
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
    if (!isOwner) return;

    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const newStatusCandidate = String(over.id);
    const task = tasks.find((item) => item.id === taskId);
    const statusOption = TASK_STATUS_OPTIONS.find((option) => option.value === newStatusCandidate);
    if (!task || !statusOption) return;

    const newStatus = statusOption.value as TaskStatus;
    if (task.status === newStatus) return;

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
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="kanban-board__columns">
          {tasksByStatus.map(({ value, label, tasks: statusTasks }) => (
            <KanbanColumn
              key={value}
              status={value}
              label={label}
              tasks={statusTasks}
              projectId={projectId}
              isOwner={isOwner}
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
