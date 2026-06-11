'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge, Button, Card, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { AdminUser, UserRole } from '@/lib/types';

export function UsersSection() {
  const qc = useQueryClient();
  const t = useT();
  const [search, setSearch] = useState('');

  const usersQuery = useQuery({
    queryKey: ['admin-users', search],
    queryFn: async () => {
      const { data } = await api.get<{ items: AdminUser[]; total: number }>('/admin/users', {
        params: { search: search || undefined, limit: 100 },
      });
      return data;
    },
  });

  const setRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      api.patch(`/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      toast.success(t('users.roleUpdated'));
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: () => toast.error(t('users.roleUpdateFailed')),
  });

  const removeUser = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      toast.success(t('users.deleted'));
      void qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: () => toast.error(t('users.deleteFailed')),
  });

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">{t('users.title')}</h2>
        <Input
          className="max-w-xs"
          placeholder={t('users.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {usersQuery.isLoading ? (
        <p className="text-sm text-slate-500">{t('app.loading')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">{t('users.colEmail')}</th>
                <th className="py-2 pr-3">{t('users.colRole')}</th>
                <th className="py-2 pr-3">{t('users.colCreated')}</th>
                <th className="py-2 pr-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {usersQuery.data?.items.map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="py-2 pr-3">
                    {u.email ?? <span className="text-slate-400">{t('users.guest')}</span>}
                  </td>
                  <td className="py-2 pr-3">
                    <Badge
                      tone={u.role === 'admin' ? 'indigo' : u.role === 'user' ? 'green' : 'slate'}
                    >
                      {u.role}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3 text-slate-500">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex flex-wrap items-center gap-1">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          setRole.mutate({ id: u.id, role: e.target.value as UserRole })
                        }
                        className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                      >
                        <option value="guest">guest</option>
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                      <Button
                        variant="danger"
                        className="px-2 py-1 text-xs"
                        onClick={() => {
                          if (confirm(t('users.confirmDelete'))) removeUser.mutate(u.id);
                        }}
                      >
                        {t('common.delete')}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {usersQuery.data && usersQuery.data.items.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">{t('common.nothingFound')}</p>
          ) : null}
        </div>
      )}
    </Card>
  );
}
