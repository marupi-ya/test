"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { deleteActivityAction } from "@/lib/actions/activities";
import { toSafeMessage } from "@/lib/utils";

export function DeleteRecordButton({
  recordId,
  redirectTo = "/activities",
}: {
  recordId: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      const result = await deleteActivityAction(recordId);
      if (result.status === "success") {
        toast.success(result.message ?? "活動記録を削除しました");
        setOpen(false);
        router.push(redirectTo);
        router.refresh();
        return;
      }
      toast.error(result.message ?? "削除できませんでした");
    } catch (error) {
      toast.error(toSafeMessage(error, "削除できませんでした"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden="true" />
        削除
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="活動記録の削除"
        description="この活動記録を削除しますか？この操作は取り消せません。"
        confirmLabel="削除する"
        destructive
        loading={loading}
        onConfirm={handleConfirm}
      />
    </>
  );
}
