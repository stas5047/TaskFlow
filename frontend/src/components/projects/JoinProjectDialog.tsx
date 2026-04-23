import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useForm } from 'react-hook-form';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { joinProjectSchema, type JoinProjectFormValues } from '@/schemas/projects.schemas';
import * as projectsService from '@/services/projects.service';
import type { ProjectDetailDto } from '@/types/projects.types';

type ApiErrorData = {
  message?: string | string[];
};

function extractErrorMessage(error: unknown): string {
  if (!axios.isAxiosError<ApiErrorData>(error)) {
    return 'Something went wrong. Please try again.';
  }

  const message = error.response?.data?.message;
  if (Array.isArray(message)) {
    return message.join(', ');
  }

  if (typeof message === 'string' && message.length > 0) {
    return message;
  }

  return 'Something went wrong. Please try again.';
}

export interface JoinProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (project: ProjectDetailDto) => void;
}

function JoinProjectDialog({ open, onOpenChange, onSuccess }: JoinProjectDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<JoinProjectFormValues>({
    resolver: zodResolver(joinProjectSchema),
    defaultValues: {
      inviteCode: '',
    },
  });

  function handleOpenChange(nextOpen: boolean): void {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset();
      setServerError(null);
    }
  }

  async function onSubmit(values: JoinProjectFormValues): Promise<void> {
    setServerError(null);

    try {
      const project = await projectsService.join(values.inviteCode);
      onSuccess(project);
    } catch (error) {
      setServerError(extractErrorMessage(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="join-project-dialog" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="join-project-dialog-title">Join a project</DialogTitle>
          <DialogDescription className="join-project-dialog-desc">
            Enter the invite code shared with you by the project owner.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="join-project-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField
              control={form.control}
              name="inviteCode"
              render={({ field }) => (
                <FormItem className="join-project-form-item">
                  <FormLabel className="join-project-form-label form-label">Invite code</FormLabel>
                  <FormControl>
                    <Input className="join-project-form-input" placeholder="e.g. tf-x7k2m-9p3qw" {...field} />
                  </FormControl>
                  <FormMessage className="project-form-message" />
                </FormItem>
              )}
            />

            <div className={`server-error${serverError ? ' visible' : ''}`} role="alert">
              <svg className="server-error-icon" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 4.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="8" cy="11" r="0.75" fill="currentColor" />
              </svg>
              <span>{serverError}</span>
            </div>

            <div className="form-footer">
              <button type="button" className="btn btn--secondary" onClick={() => handleOpenChange(false)}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={form.formState.isSubmitting}>Join project</button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default JoinProjectDialog;
