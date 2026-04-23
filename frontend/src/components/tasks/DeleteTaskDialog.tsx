import { useState } from 'react';
import axios from 'axios';
import type { MouseEvent } from 'react';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import * as tasksService from '@/services/tasks.service';
import type { TaskResponse } from '@/types/tasks.types';

type ApiErrorData = { message?: string | string[] };

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) return 'Something went wrong. Please try again.';
  const message = error.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string' && message.length > 0) return message;
  return 'Something went wrong. Please try again.';
}

export interface DeleteTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: TaskResponse | null;
  projectId: string;
  onSuccess: () => void;
}

function DeleteTaskDialog({ open, onOpenChange, task, projectId, onSuccess }: DeleteTaskDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  async function handleConfirm(event: MouseEvent): Promise<void> {
    event.preventDefault();
    if (!task) return;
    setIsDeleting(true);
    setServerError(null);
    try {
      await tasksService.remove(projectId, task.id);
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      setServerError(extractErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="dialog alert-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle className="dialog-title">Delete task</AlertDialogTitle>
          <AlertDialogDescription className="dialog-desc">
            {`Are you sure you want to delete "${task?.title ?? 'this task'}"? This action cannot be undone.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="alert-dialog-footer">
          <button type="button" className="btn btn--secondary" disabled={isDeleting} onClick={() => onOpenChange(false)}>Cancel</button>
          <button type="button" className="btn btn--destructive" disabled={isDeleting} onClick={(event) => void handleConfirm(event)}>Delete</button>
        </div>
        <div className={`server-error-inline${serverError ? ' visible' : ''}`} role="alert">
          <span>{serverError}</span>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default DeleteTaskDialog;
