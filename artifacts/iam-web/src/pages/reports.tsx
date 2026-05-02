import { useState } from "react";
import {
  useListReports,
  useGetReport,
  useDeleteReport,
  useListReportComments,
  useCreateReportComment,
  useDeleteComment,
  useCreateReport,
  useGetMe,
  getListReportsQueryKey,
  getListReportCommentsQueryKey,
  getGetReportQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, Trash2, MessageSquare, Plus, User } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ReportDetail({ reportId, onClose }: { reportId: number; onClose: () => void }) {
  const { data: report, isLoading } = useGetReport(reportId, { query: { queryKey: getGetReportQueryKey(reportId) } });
  const { data: comments, isLoading: commentsLoading } = useListReportComments(reportId, { query: { queryKey: getListReportCommentsQueryKey(reportId) } });
  const { data: me } = useGetMe();
  const isAdmin = me?.role === "admin";
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const addComment = useCreateReportComment();
  const deleteComment = useDeleteComment();
  const deleteReport = useDeleteReport();
  const [commentText, setCommentText] = useState("");
  const [deleteCommentId, setDeleteCommentId] = useState<number | null>(null);
  const [deleteReportConfirm, setDeleteReportConfirm] = useState(false);

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    addComment.mutate(
      { id: reportId, data: { content: commentText.trim() } },
      {
        onSuccess: () => {
          setCommentText("");
          queryClient.invalidateQueries({ queryKey: getListReportCommentsQueryKey(reportId) });
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: "Комментарий добавлен" });
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка добавления комментария" }),
      }
    );
  };

  const handleDeleteComment = () => {
    if (!deleteCommentId) return;
    deleteComment.mutate(
      { id: deleteCommentId },
      {
        onSuccess: () => {
          setDeleteCommentId(null);
          queryClient.invalidateQueries({ queryKey: getListReportCommentsQueryKey(reportId) });
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: "Комментарий удалён" });
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка удаления" }),
      }
    );
  };

  const handleDeleteReport = () => {
    deleteReport.mutate(
      { id: reportId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: "Отчёт удалён" });
          onClose();
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка удаления" }),
      }
    );
  };

  return (
    <>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          {isLoading ? <Skeleton className="h-6 w-3/4" /> : <DialogTitle>{report?.title}</DialogTitle>}
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="h-4 w-4" />
                <span>{report?.authorName}</span>
                <span>·</span>
                <span>{formatDate(report?.createdAt || "")}</span>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-line">{report?.content}</p>
            </>
          )}

          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              Комментарии ({comments?.length || 0})
            </h4>
            {commentsLoading ? (
              <div className="space-y-2">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : !comments || comments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Нет комментариев</p>
            ) : (
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-3 p-3 rounded-md bg-muted/40" data-testid={`card-comment-${c.id}`}>
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarFallback className="text-xs">{c.authorName?.split(" ").map((n) => n[0]).join("").slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-medium">{c.authorName}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</p>
                      </div>
                      <p className="text-sm mt-1">{c.content}</p>
                    </div>
                    {isAdmin && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 text-destructive hover:text-destructive shrink-0"
                        onClick={() => setDeleteCommentId(c.id)}
                        data-testid={`button-delete-comment-${c.id}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <Textarea
                placeholder="Напишите комментарий..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="text-sm resize-none h-20"
                data-testid="textarea-comment"
              />
            </div>
            <div className="flex justify-end mt-2">
              <Button
                size="sm"
                onClick={handleAddComment}
                disabled={!commentText.trim() || addComment.isPending}
                data-testid="button-add-comment"
              >
                {addComment.isPending ? "Отправка..." : "Добавить комментарий"}
              </Button>
            </div>
          </div>
        </div>
        {isAdmin && (
          <DialogFooter className="mt-2 border-t pt-4">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteReportConfirm(true)}
              data-testid="button-delete-report"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Удалить отчёт
            </Button>
          </DialogFooter>
        )}
      </DialogContent>

      <AlertDialog open={!!deleteCommentId} onOpenChange={() => setDeleteCommentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить комментарий?</AlertDialogTitle>
            <AlertDialogDescription>Это действие нельзя отменить.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteComment} className="bg-destructive text-destructive-foreground">Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteReportConfirm} onOpenChange={setDeleteReportConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить отчёт?</AlertDialogTitle>
            <AlertDialogDescription>Отчёт и все комментарии к нему будут удалены без возможности восстановления.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReport} className="bg-destructive text-destructive-foreground">Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function Reports() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  const { data: reports, isLoading } = useListReports(search ? { search } : {});
  const createReport = useCreateReport();

  const handleCreate = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    createReport.mutate(
      { data: { title: newTitle.trim(), content: newContent.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
          toast({ title: "Отчёт создан" });
          setShowCreateDialog(false);
          setNewTitle("");
          setNewContent("");
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка создания" }),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Отчёты</h1>
          <p className="text-muted-foreground mt-1">Отчёты сотрудников системы</p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)} data-testid="button-create-report">
          <Plus className="h-4 w-4 mr-2" />
          Создать отчёт
        </Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по названию..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-reports"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-20 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : !reports || reports.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">Отчёты не найдены</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card
              key={report.id}
              className="cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={() => setSelectedReportId(report.id)}
              data-testid={`card-report-${report.id}`}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{report.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{report.content}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-muted-foreground">{report.authorName}</span>
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs text-muted-foreground">{formatDate(report.createdAt)}</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {report.commentCount}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Report Detail Dialog */}
      <Dialog open={!!selectedReportId} onOpenChange={() => setSelectedReportId(null)}>
        {selectedReportId && (
          <ReportDetail reportId={selectedReportId} onClose={() => setSelectedReportId(null)} />
        )}
      </Dialog>

      {/* Create Report Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Новый отчёт</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium block mb-1.5">Заголовок</label>
              <Input
                placeholder="Название отчёта"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                data-testid="input-report-title"
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1.5">Содержание</label>
              <Textarea
                placeholder="Текст отчёта..."
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className="resize-none h-40"
                data-testid="textarea-report-content"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Отмена</Button>
            <Button
              onClick={handleCreate}
              disabled={!newTitle.trim() || !newContent.trim() || createReport.isPending}
              data-testid="button-submit-report"
            >
              {createReport.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
