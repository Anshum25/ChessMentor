'use client';

import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth';
import { authApi } from '@/lib/auth-api';
import { User, Settings, LogOut, ChevronDown } from 'lucide-react';

export function UserNav() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Silently fail — we still clear the local state
    } finally {
      logout();
      router.replace('/login');
    }
  };

  const initials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : '??';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id="user-nav-trigger"
          variant="ghost"
          className="flex items-center gap-2 px-3 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-white transition-all"
        >
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-xs font-bold text-white">
            {initials}
          </div>
          <span className="hidden sm:block text-sm text-white/80 max-w-[120px] truncate">
            {user?.email}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-white/40" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-56 bg-[#0f0f1a] border-white/[0.08] text-white shadow-2xl rounded-xl"
        align="end"
        forceMount
      >
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1 px-1">
            <p className="text-sm font-medium text-white truncate">{user?.email}</p>
            <p className="text-xs text-white/40 capitalize">{user?.role?.toLowerCase() ?? 'user'}</p>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-white/[0.06]" />

        <DropdownMenuGroup>
          <DropdownMenuItem
            id="user-nav-profile"
            className="text-white/70 hover:text-white hover:bg-white/[0.06] focus:bg-white/[0.06] cursor-pointer rounded-lg mx-1"
            onClick={() => router.push('/profile')}
          >
            <User className="mr-2 h-4 w-4" />
            <span>Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            id="user-nav-settings"
            className="text-white/70 hover:text-white hover:bg-white/[0.06] focus:bg-white/[0.06] cursor-pointer rounded-lg mx-1"
            onClick={() => router.push('/settings')}
          >
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="bg-white/[0.06]" />

        <DropdownMenuItem
          id="user-nav-logout"
          className="text-red-400 hover:text-red-300 hover:bg-red-500/10 focus:bg-red-500/10 cursor-pointer rounded-lg mx-1 mb-1"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
