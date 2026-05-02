import { useGetMe, useUpdateUser, useListDepartments, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Shield,
  Briefcase,
  User,
  Mail,
  Building2,
  Clock,
  LogIn,
  CalendarDays,
  Edit2,
  Check,
  X,
} from "lucide-react";

const roleLabel: Record<string, string> = {
  admin: "Администратор",
  manager: "Менеджер",
  employee: "Сотрудник",
};

const roleIcon: Record<string, typeof Shield> = {
  admin: Shield,
  manager: Briefcase,
  employee: User,
};

const roleBadge: Record<string, string> = {
  admin: "bg-red-100 text-red-700 border-red-200",
  manager: "bg-blue-100 text-blue-700 border-blue-200",
  employee: "bg-green-100 text-green-700 border-green-200",
};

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

export default function Profile() {
  const { data: me, isLoading } = useGetMe();
  const { data: departments } = useListDepartments();
  const updateUser = useUpdateUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState("");

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Card><CardContent className="p-8"><Skeleton className="h-64 w-full" /></CardContent></Card>
      </div>
    );
  }

  if (!me) return null;

  const RoleIcon = roleIcon[me.role] || User;

  const handleNameSave = () => {
    if (!newName.trim()) return;
    updateUser.mutate(
      { id: me.id, data: { fullName: newName.trim() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          toast({ title: "Имя обновлено" });
          setEditingName(false);
        },
        onError: () => toast({ variant: "destructive", title: "Ошибка обновления" }),
      }
    );
  };

  const department = departments?.find((d) => d.id === me.departmentId);

  const infoRows = [
    { icon: Mail, label: "Email", value: me.email },
    { icon: Building2, label: "Отдел", value: department?.name || me.departmentName || "Без отдела" },
    { icon: CalendarDays, label: "Дата регистрации", value: formatDate(me.createdAt) },
    { icon: LogIn, label: "Последний вход", value: formatDate(me.lastLogin) },
    { icon: Clock, label: "Последнее действие", value: formatDate(me.lastActionAt) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Личный кабинет</h1>
        <p className="text-muted-foreground mt-1">Информация о вашем профиле</p>
      </div>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <Avatar className="h-20 w-20 shrink-0">
              <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                {me.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 text-center sm:text-left">
              {editingName ? (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="h-9 text-lg font-bold max-w-xs"
                    data-testid="input-full-name"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 text-green-600 hover:text-green-700"
                    onClick={handleNameSave}
                    disabled={updateUser.isPending}
                    data-testid="button-save-name"
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9"
                    onClick={() => setEditingName(false)}
                    data-testid="button-cancel-name"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <h2 className="text-2xl font-bold" data-testid="text-full-name">{me.fullName}</h2>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground"
                    onClick={() => { setNewName(me.fullName); setEditingName(true); }}
                    data-testid="button-edit-name"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                </div>
              )}

              <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                <Badge className={`border ${roleBadge[me.role] || ""}`} variant="outline">
                  <RoleIcon className="h-3 w-3 mr-1" />
                  {roleLabel[me.role] || me.role}
                </Badge>
                <div className={`flex items-center gap-1.5 text-xs ${me.status === "online" ? "text-green-600" : "text-muted-foreground"}`}>
                  <div className={`h-2 w-2 rounded-full ${me.status === "online" ? "bg-green-500" : "bg-gray-300"}`} />
                  {me.status === "online" ? "Онлайн" : "Офлайн"}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Rows */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Сведения об аккаунте</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {infoRows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 px-6 py-4" data-testid={`row-info-${label}`}>
                <div className="p-2 rounded-lg bg-muted shrink-0">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium mt-0.5">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
