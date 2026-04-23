import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { useForm } from 'react-hook-form';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { createProjectSchema, type CreateProjectFormValues } from '@/schemas/projects.schemas';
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

export interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (project: ProjectDetailDto) => void;
}

function CreateProjectDialog({ open, onOpenChange, onSuccess }: CreateProjectDialogProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: '',
      description: '',
    },
  });

  function handleOpenChange(nextOpen: boolean): void {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset();
      setServerError(null);
    }
  }

  async function onSubmit(values: CreateProjectFormValues): Promise<void> {
    setServerError(null);

    try {
      const project = await projectsService.create(values);
      onSuccess(project);
    } catch (error) {
      setServerError(extractErrorMessage(error));
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="create-project-dialog" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="create-project-dialog-title">New project</DialogTitle>
          <DialogDescription className="create-project-dialog-desc">
            Create a project to organise your tasks and collaborate with your team.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="create-project-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem className="create-project-form-item">
                  <FormLabel className="create-project-form-label form-label">Title</FormLabel>
                  <FormControl>
                    <Input className="create-project-form-input" placeholder="e.g. Website Redesign" {...field} />
                  </FormControl>
                  <FormMessage className="project-form-message" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="create-project-form-item">
                  <FormLabel className="create-project-form-label form-label">
                    Description <span className="form-label-optional">(optional)</span>
                  </FormLabel>
                  <FormControl>
                    <textarea
                      className="create-project-form-textarea"
                      placeholder="What is this project about?"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    />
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
              <button type="submit" className="btn btn--primary" disabled={form.formState.isSubmitting}>Create project</button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default CreateProjectDialog;
