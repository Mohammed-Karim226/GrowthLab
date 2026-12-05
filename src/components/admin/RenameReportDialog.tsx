"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ApiRequestError, apiPatch } from "@/lib/api-client";
import { updateReportTitleSchema } from "@/lib/validation/schemas";
import type { ReportRow } from "@/types/database";

export default function RenameReportDialog({ report, onClose, onRenamed }: {
  report: Pick<ReportRow, "id" | "title">;
  onClose: () => void;
  onRenamed: () => void;
}) {
  const t = useTranslations("admin.reports.rename");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("admin.errors");
  const [title, setTitle] = useState(report.title);
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: { title: string }) => apiPatch<{ report: ReportRow }>(`/api/admin/reports/${report.id}`, input),
    onSuccess: () => {
      toast.success(t("success"));
      onRenamed();
    },
    onError: (cause) => setErrorKey(cause instanceof ApiRequestError ? cause.errorKey : "serverError"),
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    setErrorKey(null);
    const parsed = updateReportTitleSchema.safeParse({ title });
    if (!parsed.success) {
      setErrorKey("validationFailed");
      return;
    }
    mutation.mutate(parsed.data);
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending) onClose(); }}>
      <DialogContent className="dialog-form-content max-w-lg overflow-hidden">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col gap-5">
          <FieldGroup className="dialog-form-body gap-4">
            <Field>
              <FieldLabel htmlFor="rename-report-title">{t("titleField")}</FieldLabel>
              <Input
                id="rename-report-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={160}
                required
                disabled={mutation.isPending}
                aria-invalid={errorKey === "validationFailed"}
                aria-describedby="rename-report-title-hint"
              />
              <p id="rename-report-title-hint" className="text-xs text-slate-500">{t("titleHint")}</p>
            </Field>
            {errorKey && <FieldError role="alert">{errorKey === "validationFailed" ? t("titleHint") : tErrors(errorKey as never)}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>{tCommon("cancel")}</Button>
            <Button type="submit" className="button-primary" disabled={mutation.isPending || title.trim() === report.title}>
              {mutation.isPending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
              {mutation.isPending ? tCommon("saving") : tCommon("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
