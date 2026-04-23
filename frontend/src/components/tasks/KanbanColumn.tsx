import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

import KanbanCard from '@/components/tasks/KanbanCard';
import { cn } from '@/lib/utils';
import type { ProjectMemberSummary } from '@/types/projects.types';
import type { TaskResponse, TaskStatus } from '@/types/tasks.types';

export interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  tasks: TaskResponse[];
  projectId: string;
  isOwner: boolean;
  currentUserId: string | null;
  members: ProjectMemberSummary[];
  allTasks: TaskResponse[];
}

function KanbanColumn({ status, label, tasks, projectId, isOwner, currentUserId, members, allTasks }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div ref={setNodeRef} className={cn('kanban-column', isOver && 'kanban-column--over')}>
      <div className="kanban-column__header">
        <span className="kanban-column__label">{label}</span>
        <span className="kanban-column__count">{tasks.length}</span>
      </div>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="kanban-column__cards">
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              projectId={projectId}
              isOwner={isOwner}
              currentUserId={currentUserId}
              members={members}
              tasks={allTasks}
            />
          ))}
          {tasks.length === 0 ? <p className="kanban-column__empty">No tasks</p> : null}
        </div>
      </SortableContext>
    </div>
  );
}

export default KanbanColumn;
