import { useState } from "react";
import { useListLogs, getListLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, User, ChevronLeft, ChevronRight, Monitor } from "lucide-react";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

const PAGE_SIZE = 20;

export default function Logs() {
  const [page, setPage] = useState(0);
  const [userFilter, setUserFilter] = useState("");

  const params: Record<string, string | number> = {
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  };

  const { data, isLoading } = useListLogs(params as any, {
    query: {
      queryKey: getListLogsQueryKey(params as any),
    },
  });

  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const filteredLogs = userFilter
    ? logs.filter((l) => l.userFullName?.toLowerCase().includes(userFilter.toLowerCase()))
    : logs;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Журнал действий</h1>
        <p className="text-muted-foreground mt-1">Хронология всех действий пользователей в системе</p>
      </div>

      <Card>
        <CardContent className="p-4 flex items-center gap-3">
          <div className="relative flex-1">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Фильтр по имени сотрудника..."
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="pl-9"
              data-testid="input-filter-user"
            />
          </div>
          <Badge variant="outline" className="shrink-0 whitespace-nowrap">
            Всего: {total}
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Записи (страница {page + 1} из {totalPages || 1})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">Нет записей</div>
          ) : (
            <div className="divide-y">
              {filteredLogs.map((log, idx) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors"
                  data-testid={`row-log-${log.id}`}
                >
                  <div className="p-1.5 bg-primary/10 rounded-full mt-0.5 shrink-0">
                    <Activity className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium" data-testid={`text-log-user-${log.id}`}>{log.userFullName}</span>
                      <span className="text-sm text-muted-foreground">—</span>
                      <span className="text-sm">{log.action}</span>
                    </div>
                    {log.details && (
                      <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">{formatDate(log.createdAt)}</p>
                  </div>
                  {log.ip && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                      <Monitor className="h-3 w-3" />
                      <span>{log.ip}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            data-testid="button-prev-page"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Назад
          </Button>
          <span className="text-sm text-muted-foreground">
            {page + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            data-testid="button-next-page"
          >
            Вперёд
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
