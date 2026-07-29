"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { restoreActivityAction } from "@/lib/actions/activities";
import { toSafeMessage } from "@/lib/utils";

/** 削除済みの活動記録を復元する（管理者のみ） */
export function RestoreRecordButton({ recordId }: { recordId: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      const result = await restoreActivityAction(recordId);
      if (result.status === "success") {
        toast.success(result.message ?? "活動記録を復元しました");
        setOpen(false);
        router.refresh();
        return;
      }
      toast.error(result.message ?? "復元できませんでした");
    } catch (error) {
      toast.error(toSafeMessage(error, "復元できませんでした"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <RotateCcw aria-hidden="true" />
        復元
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="活動記録の復元"
        description="削除済みの活動記録を元に戻します。担当者の一覧に再び表示されるようになります。"
        confirmLabel="復元する"
        loading={loading}
        onConfirm={handleConfirm}
      />
    </>
  );
}
