import { useState } from "react";
import {
  useListUsers,
  useListDepartments,
  useUpdateUser,
  useDeleteUser,
  useGetMe,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Search, Trash2, Edit2, Clock, LogIn } from "lucide-react";

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const roleLabel: Record<string, string> = {
  admin: "Администратор",
  manager: "Менеджер",
  employee: "Сотрудник",
};

const roleBadge: Record<string, string> = {
  admin: "bg-red-100 text-red-700 border-red-200",
  manager: "bg-blue-100 text-blue-700 border-blue-200",
  employee: "bg-green-100 text-green-700 border-green-200",
};

export default function Employees() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: me } = useGetMe();
  const isAdmin = me?.role === "admin";

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [editingRole, setEditingRole] = useState<{ id: number; role: string } | null>(null);
  const [editingDept, setEditingDept] = useState<{ id: number; deptId: string } | null>(null);

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (roleFilter !== "all") params.role = roleFilter;
  if (statusFilter !== "all") params.status = statusFilter;
  if (deptFilter !== "all") params.department_id = deptFilter;

  const { data: users, isLoading } = useListUsers(params as any);
  const { data: departments } = useListDepartments();

  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const handleRoleChange = (userId: number, newRole: string) => {
    updateUser.mutate(
      { id: userId, data: { role: newRole as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: "Роль обновлена" });
          setEditingRole(null);
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка обновления роли" }),
      }
    );
  };

  const handleDeptChange = (userId: number, newDeptId: string) => {
    updateUser.mutate(
      { id: userId, data: { departmentId: newDeptId ? parseInt(newDeptId) : null } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: "Отдел обновлён" });
          setEditingDept(null);
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка обновления отдела" }),
      }
    );
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteUser.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: "Сотрудник удалён" });
          setDeleteId(null);
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка удаления" }),
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Сотрудники</h1>
        <p className="text-muted-foreground mt-1">Управление пользователями системы</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по имени..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-full md:w-44" data-testid="select-role">
              <SelectValue placeholder="Роль" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все роли</SelectItem>
              <SelectItem value="admin">Администратор</SelectItem>
              <SelectItem value="manager">Менеджер</SelectItem>
              <SelectItem value="employee">Сотрудник</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-40" data-testid="select-status">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="online">Онлайн</SelectItem>
              <SelectItem value="offline">Офлайн</SelectItem>
            </SelectContent>
          </Select>
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger className="w-full md:w-44" data-testid="select-dept">
              <SelectValue placeholder="Отдел" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все отделы</SelectItem>
              {departments?.map((d) => (
                <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Employee Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-32 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : !users || users.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">Сотрудники не найдены</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((user) => (
            <Card key={user.id} className="relative" data-testid={`card-employee-${user.id}`}>
              <CardContent className="p-5">
                <div className="flex items-start gap-3 mb-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarFallback className="text-sm font-semibold bg-primary/10 text-primary">
                      {user.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate" data-testid={`text-name-${user.id}`}>{user.fullName}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <div className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1 ${user.status === "online" ? "bg-green-500" : "bg-gray-300"}`} title={user.status === "online" ? "Онлайн" : "Офлайн"} />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {isAdmin && editingRole?.id === user.id ? (
                      <div className="flex gap-1 items-center">
                        <Select
                          value={editingRole.role}
                          onValueChange={(v) => setEditingRole({ id: user.id, role: v })}
                        >
                          <SelectTrigger className="h-7 text-xs w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Администратор</SelectItem>
                            <SelectItem value="manager">Менеджер</SelectItem>
                            <SelectItem value="employee">Сотрудник</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleRoleChange(user.id, editingRole.role)}>
                          ОК
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingRole(null)}>
                          Отмена
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Badge className={`text-xs border ${roleBadge[user.role] || ""}`} variant="outline">
                          {roleLabel[user.role] || user.role}
                        </Badge>
                        {isAdmin && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-5 w-5"
                            onClick={() => setEditingRole({ id: user.id, role: user.role })}
                            data-testid={`button-edit-role-${user.id}`}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isAdmin && editingDept?.id === user.id ? (
                      <div className="flex gap-1 items-center">
                        <Select
                          value={editingDept.deptId}
                          onValueChange={(v) => setEditingDept({ id: user.id, deptId: v })}
                        >
                          <SelectTrigger className="h-7 text-xs w-36">
                            <SelectValue placeholder="Выберите отдел" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="">Без отдела</SelectItem>
                            {departments?.map((d) => (
                              <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleDeptChange(user.id, editingDept.deptId)}>ОК</Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditingDept(null)}>Отмена</Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">{user.departmentName || "Без отдела"}</span>
                        {isAdmin && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-5 w-5"
                            onClick={() => setEditingDept({ id: user.id, deptId: String(user.departmentId || "") })}
                            data-testid={`button-edit-dept-${user.id}`}
                          >
                            <Edit2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-muted-foreground border-t pt-2 mt-2">
                    <div className="flex items-center gap-1.5">
                      <LogIn className="h-3 w-3" />
                      <span>Вход: {formatDate(user.lastLogin)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />
                      <span>Действие: {formatDate(user.lastActionAt)}</span>
                    </div>
                  </div>
                </div>

                {isAdmin && user.id !== me?.id && (
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(user.id)}
                      data-testid={`button-delete-${user.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить сотрудника?</AlertDialogTitle>
            <AlertDialogDescription>Это действие нельзя отменить. Все данные сотрудника будут удалены.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
