"use client";

import Link from "next/link";
import { MoreVertical, Pencil, Trash2, Users } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@mestakara/ui/dropdown-menu";

import { needsSubUnit } from "../domain/user-account-rules";
import type { UserAccountResource } from "../domain/user-account";

const LIST_URL = "/dashboard/manajemen-role";

/**
 * Menu titik tiga di baris akun:
 *
 *   ✎ Edit Akun
 *   👥 Edit Karyawan Dikelola   (hanya Admin Sub Unit)
 *   ─────────
 *   🗑 Hapus Akun
 */
export function AkunRowActions({ account, onDelete }: { account: UserAccountResource; onDelete: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Aksi untuk akun ${account.name}`}>
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`${LIST_URL}/${account.id}/edit`}>
            <Pencil />
            Edit Akun
          </Link>
        </DropdownMenuItem>
        {needsSubUnit(account.role) && (
          <DropdownMenuItem asChild>
            <Link href={`${LIST_URL}/${account.id}/karyawan-dikelola`}>
              <Users />
              Edit Karyawan Dikelola
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 />
          Hapus Akun
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
