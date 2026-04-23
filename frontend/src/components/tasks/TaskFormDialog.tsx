import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { Check, ChevronDown } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { taskFormSchema, type TaskFormValues } from '@/schemas/tasks.schemas';
import * as tasksService from '@/services/tasks.service';
import { cn } from '@/lib/utils';
import type { CreateTaskInput, TaskResponse, UpdateTaskInput } from '@/types/tasks.types';
import { CRITICALITY_OPTIONS, TASK_STATUS_OPTIONS } from '@/types/tasks.types';
import type { ProjectMemberSummary } from '@/types/projects.types';

type ApiErrorData = { message?: string | string[] };

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) return 'Something went wrong. Please try again.';
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string' && message.length > 0) return message;
  return 'Something went wrong. Please try again.';
}

function computeDefaults(editingTask: TaskResponse | null): TaskFormValues {
  return {
    title: editingTask?.title ?? '',
    description: editingTask?.description ?? '',
    status: editingTask?.status ?? 'todo',
    deadline: editingTask?.deadline ? editingTask.deadline.split('T')[0] : '',
    assigneeId: editingTask?.assignee?.id ?? '__unassigned__',
    criticality: editingTask?.criticality ?? 1,
    dependsOnTaskIds: editingTask?.dependsOn.map((task) => task.id) ?? [],
  };
}

interface DependencySelectProps {
  tasks: TaskResponse[];
  excludeTaskId?: string;
  selectedTaskIds: string[];
  onChange: (taskIds: string[]) => void;
  disabled?: boolean;
}

function DependencySelect({ tasks, excludeTaskId, selectedTaskIds, onChange, disabled = false }: DependencySelectProps) {
  const [open, setOpen] = useState(false);
  const options = useMemo(() => tasks.filter((task) => task.id !== excludeTaskId), [excludeTaskId, tasks]);

  function toggle(taskId: string): void {
    if (disabled) return;
    const next = selectedTaskIds.includes(taskId)
      ? selectedTaskIds.filter((id) => id !== taskId)
      : [...selectedTaskIds, taskId];
    onChange(next);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-between h-[2.375rem] font-normal text-sm"
          disabled={disabled}
        >
          {selectedTaskIds.length > 0 ? `${selectedTaskIds.length} tasks selected` : 'Select dependencies...'}
          <ChevronDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search task..." />
          <CommandList>
            <CommandEmpty>No task found.</CommandEmpty>
            <CommandGroup>
              {options.map((task) => (
                <CommandItem key={task.id} value={`${task.title} ${task.id}`} onSelect={() => toggle(task.id)}>
                  <Check className={cn('h-4 w-4', selectedTaskIds.includes(task.id) ? 'opacity-100' : 'opacity-0')} />
                  <span className="truncate">{task.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  members: ProjectMemberSummary[];
  tasks: TaskResponse[];
  editingTask: TaskResponse | null;
  onSuccess: () => void;
  readOnly?: boolean;
}

function TaskFormDialog({ open, onOpenChange, projectId, members, tasks, editingTask, onSuccess, readOnly = false }: TaskFormDialogProps) {
  type TaskFormInput = z.input<typeof taskFormSchema>;
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: computeDefaults(editingTask),
  });

  useEffect(() => {
    if (!open || editingTask) form.reset(computeDefaults(editingTask));
  }, [editingTask, form, open]);

  function handleOpenChange(nextOpen: boolean): void {
    onOpenChange(nextOpen);
    if (!nextOpen) setServerError(null);
  }

  async function onSubmit(values: TaskFormValues): Promise<void> {
    if (readOnly) return;
    setServerError(null);
    const dto: UpdateTaskInput = {
      title: values.title,
      criticality: values.criticality,
      dependsOnTaskIds: values.dependsOnTaskIds,
      ...(values.description ? { description: values.description } : {}),
      ...(values.deadline ? { deadline: `${values.deadline}T00:00:00.000Z` } : {}),
      ...(values.assigneeId && values.assigneeId !== '__unassigned__' ? { assigneeId: values.assigneeId } : {}),
    };

    try {
      if (editingTask) {
        await tasksService.update(projectId, editingTask.id, dto);
      } else {
        await tasksService.create(projectId, dto as CreateTaskInput);
      }
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      setServerError(extractErrorMessage(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="dialog task-form-dialog" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="dialog-title">{readOnly ? 'Task details' : editingTask ? 'Edit task' : 'New task'}</DialogTitle>
          <DialogDescription className="dialog-desc">
            {readOnly
              ? 'View task details.'
              : editingTask
                ? 'Update the task details.'
                : 'Fill in the details below to create a new task.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem className="form-item"><FormLabel className="form-label">Title</FormLabel><FormControl><Input className="form-input" disabled={readOnly} {...field} /></FormControl><FormMessage className="form-message" /></FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem className="form-item"><FormLabel className="form-label">Description <span className="optional">(optional)</span></FormLabel><FormControl><textarea className="form-textarea" value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} readOnly={readOnly} /></FormControl><FormMessage className="form-message" /></FormItem>
            )} />
            <div className="form-row">
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem className="form-item"><FormLabel className="form-label">Status</FormLabel><Select onValueChange={field.onChange} value={field.value} disabled={readOnly}><FormControl><SelectTrigger className="form-select-trigger"><SelectValue /></SelectTrigger></FormControl><SelectContent>{TASK_STATUS_OPTIONS.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select><FormMessage className="form-message" /></FormItem>
              )} />
              <FormField control={form.control} name="deadline" render={({ field }) => (
                <FormItem className="form-item"><FormLabel className="form-label">Deadline <span className="optional">(optional)</span></FormLabel><FormControl><input type="date" className={cn('form-date')} value={field.value ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} disabled={readOnly} /></FormControl><FormMessage className="form-message" /></FormItem>
              )} />
            </div>
            <div className="form-row">
              <FormField control={form.control} name="assigneeId" render={({ field }) => (
                <FormItem className="form-item"><FormLabel className="form-label">Assignee</FormLabel><Select onValueChange={field.onChange} value={field.value ?? '__unassigned__'} disabled={readOnly}><FormControl><SelectTrigger className="form-select-trigger"><SelectValue /></SelectTrigger></FormControl><SelectContent><SelectItem value="__unassigned__">Unassigned</SelectItem>{members.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}</SelectContent></Select><FormMessage className="form-message" /></FormItem>
              )} />
              <FormField control={form.control} name="criticality" render={({ field }) => (
                <FormItem className="form-item"><FormLabel className="form-label">Criticality</FormLabel><Select value={String(field.value)} onValueChange={(value) => field.onChange(Number(value))} disabled={readOnly}><FormControl><SelectTrigger className="form-select-trigger"><SelectValue /></SelectTrigger></FormControl><SelectContent>{CRITICALITY_OPTIONS.map((option) => <SelectItem key={option.value} value={String(option.value)}>{option.label}</SelectItem>)}</SelectContent></Select><FormMessage className="form-message" /></FormItem>
              )} />
            </div>
            <FormField control={form.control} name="dependsOnTaskIds" render={({ field }) => (
              <FormItem className="form-item"><FormLabel className="form-label">Depends on <span className="optional">(optional)</span></FormLabel><FormControl><DependencySelect tasks={tasks} excludeTaskId={editingTask?.id} selectedTaskIds={field.value ?? []} onChange={field.onChange} disabled={readOnly} /></FormControl><FormMessage className="form-message" /></FormItem>
            )} />
            <div className={`server-error-inline${serverError ? ' visible' : ''}`} role="alert"><span>{serverError}</span></div>
            <div className="form-footer">
              <button type="button" className="btn btn--secondary" onClick={() => handleOpenChange(false)}>{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly ? (
                <button type="submit" className="btn btn--primary" disabled={form.formState.isSubmitting}>{editingTask ? 'Save changes' : 'Create task'}</button>
              ) : null}
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default TaskFormDialog;
