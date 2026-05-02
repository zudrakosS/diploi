import { useGetDashboardStats, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, UserCheck, UserX, Building2, FileText, Activity, Shield, Briefcase, User } from "lucide-react";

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

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();

  const statCards = stats
    ? [
        { label: "Всего сотрудников", value: stats.totalUsers, icon: Users, color: "text-blue-600" },
        { label: "Онлайн", value: stats.onlineUsers, icon: UserCheck, color: "text-green-600" },
        { label: "Офлайн", value: stats.offlineUsers, icon: UserX, color: "text-gray-500" },
        { label: "Отделов", value: stats.totalDepartments, icon: Building2, color: "text-purple-600" },
        { label: "Всего отчётов", value: stats.totalReports, icon: FileText, color: "text-orange-600" },
        { label: "Отчётов за 7 дней", value: stats.recentReports, icon: Activity, color: "text-indigo-600" },
      ]
    : [];

  const roleCards = stats
    ? [
        { label: "Администраторы", value: stats.adminCount, icon: Shield, color: "bg-red-50 text-red-700 border-red-200" },
        { label: "Менеджеры", value: stats.managerCount, icon: Briefcase, color: "bg-blue-50 text-blue-700 border-blue-200" },
        { label: "Сотрудники", value: stats.employeeCount, icon: User, color: "bg-green-50 text-green-700 border-green-200" },
      ]
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Главная</h1>
        <p className="text-muted-foreground mt-1">Обзор системы управления доступом</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statsLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}><CardContent className="p-6"><Skeleton className="h-12 w-full" /></CardContent></Card>
            ))
          : statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.label} data-testid={`card-stat-${s.label}`}>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-muted">
                      <Icon className={`h-5 w-5 ${s.color}`} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      {/* Role Distribution */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Распределение по ролям</h2>
        <div className="grid grid-cols-3 gap-4">
          {statsLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}><CardContent className="p-5"><Skeleton className="h-10 w-full" /></CardContent></Card>
              ))
            : roleCards.map((r) => {
                const Icon = r.icon;
                return (
                  <Card key={r.label} className={`border ${r.color}`} data-testid={`card-role-${r.label}`}>
                    <CardContent className="p-5 flex flex-col items-center text-center gap-2">
                      <Icon className="h-6 w-6" />
                      <p className="text-2xl font-bold">{r.value}</p>
                      <p className="text-xs font-medium">{r.label}</p>
                    </CardContent>
                  </Card>
                );
              })}
        </div>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Последние действия</CardTitle>
        </CardHeader>
        <CardContent>
          {activityLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : !activity || activity.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-8">Нет данных о действиях</p>
          ) : (
            <div className="space-y-2">
              {activity.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 py-2 px-3 rounded-md hover:bg-muted/50 transition-colors"
                  data-testid={`row-activity-${log.id}`}
                >
                  <div className="p-1.5 bg-primary/10 rounded-full mt-0.5">
                    <Activity className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{log.userFullName}</span>
                      {" — "}
                      <span className="text-muted-foreground">{log.action}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(log.createdAt)}</p>
                  </div>
                  {log.ip && (
                    <Badge variant="outline" className="text-xs shrink-0">
                      {log.ip}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
